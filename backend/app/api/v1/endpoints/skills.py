from fastapi import APIRouter
from app.repositories.base_repository import skills_repo

router = APIRouter()


@router.get("")
async def get_skills():
    skills = await skills_repo.find_many()
    return {"success": True, "results": len(skills), "data": skills}


@router.get("/{skill_id}")
async def get_skill(skill_id: str):
    skill = await skills_repo.get_by_key_or_404(skill_id, not_found_detail="Skill not found.")
    return {"success": True, "data": skill}
