from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, status
from typing import Dict, List, Optional
import json
from app.core.security import decode_access_token
from app.db.mongodb import get_database

router = APIRouter()

ALLOWED_WS_MESSAGE_TYPES = {"CHAT_MESSAGE", "MILESTONE_UPDATE", "TYPING"}
MAX_WS_PAYLOAD_CHARS = 4096


class ConnectionManager:
    def __init__(self):
        # exchange_id -> List[WebSocket]
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, exchange_id: str, websocket: WebSocket):
        await websocket.accept()
        if exchange_id not in self.active_connections:
            self.active_connections[exchange_id] = []
        self.active_connections[exchange_id].append(websocket)

    def disconnect(self, exchange_id: str, websocket: WebSocket):
        if exchange_id in self.active_connections:
            if websocket in self.active_connections[exchange_id]:
                self.active_connections[exchange_id].remove(websocket)
            if not self.active_connections[exchange_id]:
                del self.active_connections[exchange_id]

    async def broadcast_to_exchange(self, exchange_id: str, message: dict):
        if exchange_id not in self.active_connections:
            return
        payload = json.dumps(message)
        stale_connections: List[WebSocket] = []
        for connection in list(self.active_connections[exchange_id]):
            try:
                await connection.send_text(payload)
            except Exception:
                stale_connections.append(connection)
        for stale in stale_connections:
            self.disconnect(exchange_id, stale)


manager = ConnectionManager()


@router.websocket("/ws/exchange/{exchange_id}")
async def exchange_websocket(
    websocket: WebSocket,
    exchange_id: str,
    token: Optional[str] = Query(None),
):
    if not exchange_id or len(exchange_id) > 64:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    raw_token = token
    if not raw_token:
        auth_header = websocket.headers.get("authorization", "")
        if auth_header.startswith("Bearer "):
            raw_token = auth_header.split(" ", 1)[1]

    payload = decode_access_token(raw_token or "")
    if not payload or not payload.get("userId"):
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    safe_user_id = str(payload["userId"]).strip()[:64]
    db = get_database()
    if db is not None:
        exchange_doc = await db.exchanges.find_one(
            {"$or": [{"exchangeId": exchange_id}, {"id": exchange_id}]}
        )
        is_participant = bool(
            exchange_doc
            and safe_user_id in (exchange_doc.get("requesterId"), exchange_doc.get("recipientId"))
        )
        if not is_participant and payload.get("role") != "admin":
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

    await manager.connect(exchange_id, websocket)
    try:
        # Notify room of peer joining
        await manager.broadcast_to_exchange(exchange_id, {
            "type": "USER_JOINED",
            "userId": safe_user_id,
            "message": f"Peer {safe_user_id} joined the exchange session workspace."
        })

        while True:
            data = await websocket.receive_text()
            if len(data) > MAX_WS_PAYLOAD_CHARS:
                continue
            try:
                parsed = json.loads(data)
                if not isinstance(parsed, dict):
                    continue
                msg_type = parsed.get("type", "CHAT_MESSAGE")
                if msg_type not in ALLOWED_WS_MESSAGE_TYPES:
                    msg_type = "CHAT_MESSAGE"
                content = str(parsed.get("content", ""))[:2000]
                timestamp = str(parsed.get("timestamp", ""))[:64]

                await manager.broadcast_to_exchange(exchange_id, {
                    "type": msg_type,
                    "senderId": safe_user_id,
                    "content": content,
                    "timestamp": timestamp
                })
            except Exception:
                pass
    except WebSocketDisconnect:
        manager.disconnect(exchange_id, websocket)
        await manager.broadcast_to_exchange(exchange_id, {
            "type": "USER_LEFT",
            "userId": safe_user_id,
            "message": f"Peer {safe_user_id} disconnected."
        })
