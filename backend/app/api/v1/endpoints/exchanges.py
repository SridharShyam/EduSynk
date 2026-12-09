from datetime import datetime, timezone
from typing import Literal, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from app.repositories.base_repository import exchanges_repo

router = APIRouter()


class ProposeExchangeSchema(BaseModel):
    requesterId: str = Field(..., min_length=1, max_length=80)
    providerId: str = Field(..., min_length=1, max_length=80)
    skillOffered: str = Field(..., min_length=1, max_length=120)
    skillRequested: str = Field(..., min_length=1, max_length=120)
    message: Optional[str] = Field(
        "Hello! I would love to start a 1-on-1 skill exchange with you.",
        max_length=500,
    )


class UpdateExchangeStatusSchema(BaseModel):
    status: Literal["pending", "active", "completed", "declined", "cancelled"]


@router.get("")
async def get_exchanges(userId: Optional[str] = None):
    query = {"$or": [{"requesterId": userId}, {"providerId": userId}]} if userId else None
    exchanges = await exchanges_repo.find_many(query)
    return {"success": True, "results": len(exchanges), "data": exchanges}


@router.post("")
async def create_exchange(payload: ProposeExchangeSchema):
    if payload.requesterId == payload.providerId:
        raise HTTPException(status_code=400, detail="Cannot request a skill exchange with yourself.")

    existing = await exchanges_repo.find_one({
        "requesterId": payload.requesterId,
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
        "requesterId": payload.requesterId,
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
async def get_exchange_by_id(exchange_id: str):
    exchange = await exchanges_repo.get_by_key_or_404(
        exchange_id,
        not_found_detail="Exchange workspace not found.",
    )
    return {"success": True, "data": exchange}


@router.put("/{exchange_id}/status")
async def update_exchange_status(exchange_id: str, payload: UpdateExchangeStatusSchema):
    updated = await exchanges_repo.update_by_key(
        exchange_id,
        {"$set": {"status": payload.status, "updatedAt": datetime.now(timezone.utc).isoformat()}},
        not_found_detail="Exchange not found.",
    )
    return {"success": True, "data": updated}
