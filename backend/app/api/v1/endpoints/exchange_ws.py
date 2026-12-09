from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, status
from typing import Dict, List
import json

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
    user_id: str = Query("anonymous", max_length=64)
):
    if not exchange_id or len(exchange_id) > 64:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    safe_user_id = user_id.strip()[:64] or "anonymous"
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
