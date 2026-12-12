from datetime import datetime, timezone
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from app.core.security import get_current_user
from app.repositories.base_repository import exchanges_repo

router = APIRouter()


class ProposeExchangeSchema(BaseModel):
    requesterId: Optional[str] = Field(None, max_length=80)
    providerId: str = Field(..., min_length=1, max_length=80)
    skillOffered: str = Field(..., min_length=1, max_length=120)
    skillRequested: str = Field(..., min_length=1, max_length=120)
    message: Optional[str] = Field(
        "Hello! I would love to start a 1-on-1 skill exchange with you.",
        max_length=500,
    )


class UpdateExchangeStatusSchema(BaseModel):
    status: Literal["pending", "active", "completed", "declined", "cancelled"]


def _assert_exchange_participant(exchange: dict, current_user: dict) -> None:
    uid = current_user.get("userId")
    if current_user.get("role") == "admin":
        return
    if uid not in (exchange.get("requesterId"), exchange.get("providerId")):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a participant in this exchange.",
        )


@router.get("")
async def get_exchanges(
    userId: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    uid = current_user.get("userId")
    if current_user.get("role") == "admin" and userId:
        query = {"$or": [{"requesterId": userId}, {"providerId": userId}]}
    elif current_user.get("role") == "admin":
        query = None
    else:
        query = {"$or": [{"requesterId": uid}, {"providerId": uid}]}
    exchanges = await exchanges_repo.find_many(query)
    return {"success": True, "results": len(exchanges), "data": exchanges}


@router.post("")
async def create_exchange(
    payload: ProposeExchangeSchema,
    current_user: dict = Depends(get_current_user),
):
    requester_id = current_user.get("userId")
    if requester_id == payload.providerId:
        raise HTTPException(status_code=400, detail="Cannot request a skill exchange with yourself.")

    existing = await exchanges_repo.find_one({
        "requesterId": requester_id,
        "providerId": payload.providerId,
        "status": {"$in": ["pending", "active"]},
    })
    if existing:
        raise HTTPException(
            status_code=400,
            detail="An active or pending exchange request already exists between you two.",
        )

    exchange_doc = {
        "exchangeId": f"exc_{int(datetime.now(timezone.utc).timestamp())}",
        "requesterId": requester_id,
        "providerId": payload.providerId,
        "skillOffered": payload.skillOffered,
        "skillRequested": payload.skillRequested,
        "message": payload.message,
        "status": "pending",
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "goals": [
            {"id": "g1", "title": f"Master basics of {payload.skillRequested}", "completed": False},
            {"id": "g2", "title": f"Teach core concepts of {payload.skillOffered}", "completed": False},
        ],
        "progress": 0,
    }
    created = await exchanges_repo.insert(exchange_doc)
    return {"success": True, "data": created}


@router.get("/{exchange_id}")
async def get_exchange_by_id(
    exchange_id: str,
    current_user: dict = Depends(get_current_user),
):
    exchange = await exchanges_repo.get_by_key_or_404(
        exchange_id,
        not_found_detail="Exchange workspace not found.",
    )
    _assert_exchange_participant(exchange, current_user)
    return {"success": True, "data": exchange}


@router.put("/{exchange_id}/status")
async def update_exchange_status(
    exchange_id: str,
    payload: UpdateExchangeStatusSchema,
    current_user: dict = Depends(get_current_user),
):
    exchange = await exchanges_repo.get_by_key_or_404(
        exchange_id,
        not_found_detail="Exchange not found.",
    )
    _assert_exchange_participant(exchange, current_user)
    updated = await exchanges_repo.update_by_key(
        exchange_id,
        {"$set": {"status": payload.status, "updatedAt": datetime.now(timezone.utc).isoformat()}},
        not_found_detail="Exchange not found.",
    )
    return {"success": True, "data": updated}
