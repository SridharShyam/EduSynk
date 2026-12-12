from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from app.core.security import get_current_user
from app.repositories.base_repository import exchanges_repo, sessions_repo

router = APIRouter()


class CreateSessionSchema(BaseModel):
    exchangeId: str = Field(..., min_length=1, max_length=80)
    hostId: str = Field(..., min_length=1, max_length=80)
    attendeeId: str = Field(..., min_length=1, max_length=80)
    topic: str = Field(..., min_length=1, max_length=160)
    date: str = Field(..., min_length=4, max_length=40)
    durationMinutes: Optional[int] = Field(60, ge=5, le=480)
    notes: Optional[str] = Field("Live 1-on-1 peer session logged.", max_length=1000)


@router.get("")
async def get_sessions(
    exchangeId: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    uid = current_user.get("userId")
    if current_user.get("role") == "admin":
        query = {"exchangeId": exchangeId} if exchangeId else None
    else:
        user_scope = {"$or": [{"hostId": uid}, {"attendeeId": uid}]}
        query = {"$and": [{"exchangeId": exchangeId}, user_scope]} if exchangeId else user_scope
    sessions = await sessions_repo.find_many(query)
    return {"success": True, "results": len(sessions), "data": sessions}


@router.post("")
async def create_session(
    payload: CreateSessionSchema,
    current_user: dict = Depends(get_current_user),
):
    uid = current_user.get("userId")
    if current_user.get("role") != "admin" and uid not in (payload.hostId, payload.attendeeId):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only log sessions you participate in.",
        )

    session_doc = {
        "sessionId": f"ses_{int(datetime.now(timezone.utc).timestamp())}",
        "exchangeId": payload.exchangeId,
        "hostId": payload.hostId,
        "attendeeId": payload.attendeeId,
        "topic": payload.topic,
        "date": payload.date,
        "durationMinutes": payload.durationMinutes,
        "notes": payload.notes,
        "status": "completed",
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
    created = await sessions_repo.insert(session_doc)

    # Best-effort progress increment if the exchange exists in MongoDB
    if await exchanges_repo.find_by_key(payload.exchangeId):
        await exchanges_repo.update_by_key(payload.exchangeId, {"$inc": {"progress": 25}})

    return {"success": True, "data": created}
