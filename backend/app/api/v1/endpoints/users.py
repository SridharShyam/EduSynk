from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from app.core.security import get_current_user
from app.repositories.base_repository import users_repo

router = APIRouter()


class UserUpdateSchema(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    bio: Optional[str] = Field(None, max_length=500)
    university: Optional[str] = Field(None, max_length=120)
    major: Optional[str] = Field(None, max_length=120)
    availability: Optional[str] = Field(None, max_length=80)
    learningFormat: Optional[str] = Field(None, max_length=40)
    preferredFormat: Optional[str] = Field(None, max_length=40)
    hourlyRate: Optional[int] = Field(None, ge=0, le=200)
    skillsToTeach: Optional[List[dict]] = None
    skillsToLearn: Optional[List[dict]] = None
    teachSkills: Optional[List[dict]] = None
    learnSkills: Optional[List[dict]] = None


@router.get("")
async def get_users():
    users = await users_repo.find_many()
    return {"success": True, "results": len(users), "data": users}


@router.get("/{user_id}")
async def get_user_by_id(user_id: str):
    user = await users_repo.get_by_key_or_404(user_id, not_found_detail="Student user not found.")
    return {"success": True, "data": user}


@router.put("/{user_id}")
async def update_user(
    user_id: str,
    payload: UserUpdateSchema,
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("userId") != user_id and current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update your own profile.",
        )

    updates = payload.model_dump(exclude_none=True)
    if not updates:
        user = await users_repo.get_by_key_or_404(user_id, not_found_detail="Student not found.")
        return {"success": True, "data": user}

    updated = await users_repo.update_by_key(
        user_id,
        {"$set": updates},
        not_found_detail="Student not found.",
    )
    return {"success": True, "data": updated}
