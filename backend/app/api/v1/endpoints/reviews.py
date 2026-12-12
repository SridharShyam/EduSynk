from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from app.core.security import get_current_user
from app.repositories.base_repository import reviews_repo, users_repo

router = APIRouter()


class CreateReviewSchema(BaseModel):
    exchangeId: str = Field(..., min_length=1, max_length=80)
    reviewerId: Optional[str] = Field(None, max_length=80)
    revieweeId: str = Field(..., min_length=1, max_length=80)
    rating: int = Field(..., ge=1, le=5)
    comment: str = Field(..., min_length=1, max_length=1000)
    endorsedSkillId: Optional[str] = Field(None, max_length=80)
    traits: Optional[list[str]] = None


@router.get("")
async def get_reviews(revieweeId: Optional[str] = None):
    query = {"revieweeId": revieweeId} if revieweeId else None
    reviews = await reviews_repo.find_many(query)
    return {"success": True, "results": len(reviews), "data": reviews}


@router.post("")
async def create_review(
    payload: CreateReviewSchema,
    current_user: dict = Depends(get_current_user),
):
    reviewer_id = current_user.get("userId")
    if reviewer_id == payload.revieweeId:
        raise HTTPException(status_code=400, detail="Cannot review yourself.")

    existing = await reviews_repo.find_one({
        "exchangeId": payload.exchangeId,
        "reviewerId": reviewer_id,
    })
    if existing:
        raise HTTPException(status_code=400, detail="You have already submitted a review for this skill exchange.")

    review_doc = {
        "reviewId": f"rev_{int(datetime.now(timezone.utc).timestamp())}",
        "exchangeId": payload.exchangeId,
        "reviewerId": reviewer_id,
        "revieweeId": payload.revieweeId,
        "rating": payload.rating,
        "comment": payload.comment,
        "endorsedSkillId": payload.endorsedSkillId,
        "traits": payload.traits or [],
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
    created = await reviews_repo.insert(review_doc)

    # Recompute normalized 0-100 reputation score from all reviews for this reviewee
    all_reviews = await reviews_repo.find_many({"revieweeId": payload.revieweeId})
    if all_reviews:
        avg_rating = sum(r.get("rating", 0) for r in all_reviews) / len(all_reviews)
        normalized_rep = min(100, round((avg_rating / 5) * 100))
        inc_ops = {}
        if payload.endorsedSkillId:
            inc_ops[f"endorsements.{payload.endorsedSkillId}"] = 1
        for trait in (payload.traits or []):
            safe_trait = trait.replace(".", "_")
            inc_ops[f"traitCounts.{safe_trait}"] = 1

        update_ops = {"$set": {"reputationScore": normalized_rep}}
        if inc_ops:
            update_ops["$inc"] = inc_ops
        if await users_repo.find_by_key(payload.revieweeId):
            await users_repo.update_by_key(payload.revieweeId, update_ops)

    return {"success": True, "data": created}
