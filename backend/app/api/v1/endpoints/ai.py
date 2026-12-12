from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
from app.core.security import get_current_user
from app.services.ai_service import AIService

router = APIRouter()


class AIChatSchema(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    userContext: Optional[Dict[str, Any]] = None


@router.post("/chat")
async def chat_with_ai(
    payload: AIChatSchema,
    current_user: dict = Depends(get_current_user),
):
    result = await AIService.get_chat_response(
        user_message=payload.message,
        user_context=payload.userContext or {}
    )
    return {
        "success": True,
        "reply": result["reply"],
        "source": result["source"]
    }
