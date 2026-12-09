from fastapi import APIRouter
from pydantic import BaseModel
from app.repositories.base_repository import users_repo
from app.services.synergy_service import SynergyService

router = APIRouter()


class CalculateSynergySchema(BaseModel):
    studentAId: str
    studentBId: str


@router.post("/calculate")
async def calculate_synergy(payload: CalculateSynergySchema):
    student_a = await users_repo.get_by_key_or_404(
        payload.studentAId,
        not_found_detail="Student A not found for synergy calculation.",
    )
    student_b = await users_repo.get_by_key_or_404(
        payload.studentBId,
        not_found_detail="Student B not found for synergy calculation.",
    )
    synergy_data = SynergyService.calculate_match_synergy(student_a, student_b)
    return {
        "success": True,
        "data": {
            "studentA": student_a,
            "studentB": student_b,
            "synergy": synergy_data,
        },
    }


@router.get("/matches/{student_id}")
async def get_matches(student_id: str):
    target_student = await users_repo.get_by_key_or_404(
        student_id,
        not_found_detail="Student not found.",
    )
    peers = await users_repo.find_many({"$and": [{"userId": {"$ne": student_id}}, {"id": {"$ne": student_id}}]})

    matches = [
        {"peer": peer, "synergy": SynergyService.calculate_match_synergy(target_student, peer)}
        for peer in peers
    ]
    matches.sort(key=lambda x: x["synergy"]["score"], reverse=True)
    return {"success": True, "results": len(matches), "data": matches}
