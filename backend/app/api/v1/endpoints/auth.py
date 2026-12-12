from datetime import datetime, timedelta, timezone
import hashlib
import logging
import secrets
from fastapi import APIRouter, HTTPException, Depends, status
import httpx
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from urllib.parse import quote
import uuid
from app.db.mongodb import get_database
from app.core.config import settings
from app.core.security import get_password_hash, verify_password, create_access_token, get_current_user
from app.utils.bson_util import fix_id

router = APIRouter()


class RegisterSchema(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    university: Optional[str] = Field("Global University", max_length=120)
    major: Optional[str] = Field("Computer Science", max_length=120)


class LoginSchema(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class ForgotPasswordSchema(BaseModel):
    email: EmailStr


class ResetPasswordSchema(BaseModel):
    token: str = Field(..., min_length=16, max_length=256)
    newPassword: str = Field(..., min_length=8, max_length=128)


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterSchema):
    db = get_database()
    normalized_email = payload.email.strip().lower()
    existing_user = await db.users.find_one({"email": normalized_email})
    if existing_user:
        raise HTTPException(status_code=400, detail="User with this email already exists.")

    clean_name = payload.name.strip()
    email_prefix = normalized_email.split("@")[0][:24]
    unique_suffix = uuid.uuid4().hex[:8]
    hashed_pwd = get_password_hash(payload.password)

    user_doc = {
        "userId": f"std_{email_prefix}_{unique_suffix}",
        "name": clean_name,
        "email": normalized_email,
        "password": hashed_pwd,
        "role": "student",
        "university": (payload.university or "Global University").strip(),
        "major": (payload.major or "Computer Science").strip(),
        "avatar": "",
        "reputationScore": settings.REPUTATION_INITIAL_SCORE,
        "verifiedBadge": "",
        "completedExchangesCount": 0,
        "endorsements": {},
        "traitCounts": {},
        "skillsToTeach": [],
        "skillsToLearn": [],
        "teachSkills": [],
        "learnSkills": [],
        "learningFormat": "Online Live Sessions",
        "preferredFormat": "Online Live Sessions",
        "availability": "Flexible"
    }

    res = await db.users.insert_one(user_doc)
    user_doc["_id"] = str(res.inserted_id)
    user_doc["id"] = str(res.inserted_id)
    user_doc.pop("password", None)

    token = create_access_token({"userId": user_doc["userId"], "email": user_doc["email"], "role": user_doc["role"]})
    return {
        "success": True,
        "data": {
            "user": fix_id(user_doc),
            "token": token
        }
    }

@router.post("/login")
async def login(payload: LoginSchema):
    db = get_database()
    user = await db.users.find_one({"email": payload.email.lower()})
    if not user or not verify_password(payload.password, user.get("password", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
        
    user_dict = fix_id(user)
    user_dict.pop("password", None)
    
    token = create_access_token({"userId": user_dict.get("userId", user_dict.get("id")), "email": user_dict.get("email"), "role": user_dict.get("role", "student")})
    return {
        "success": True,
        "data": {
            "user": user_dict,
            "token": token
        }
    }

@router.get("/me")
async def me(current_user: dict = Depends(get_current_user)):
    db = get_database()
    user_id = current_user.get("userId")
    user = await db.users.find_one({"$or": [{"userId": user_id}, {"id": user_id}]})
    if not user:
        return {"success": True, "data": current_user}
    user_dict = fix_id(user)
    user_dict.pop("password", None)
    return {"success": True, "data": user_dict}


@router.post("/forgot-password")
async def forgot_password(payload: ForgotPasswordSchema):
    db = get_database()
    normalized_email = payload.email.strip().lower()
    user = await db.users.find_one({"email": normalized_email})
    if user:
        raw_token = secrets.token_urlsafe(32)
        token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
        expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)
        await db.password_resets.delete_many({"userId": user.get("userId")})
        await db.password_resets.insert_one({
            "tokenHash": token_hash,
            "userId": user.get("userId"),
            "email": normalized_email,
            "expiresAt": expires_at,
        })
        if settings.RESEND_API_KEY:
            try:
                async with httpx.AsyncClient(timeout=8.0) as client:
                    await client.post(
                        "https://api.resend.com/emails",
                        headers={"Authorization": f"Bearer {settings.RESEND_API_KEY}"},
                        json={
                            "from": settings.EMAIL_FROM,
                            "to": [normalized_email],
                            "subject": "EduSynk Password Reset Token",
                            "text": (
                                "Use this token within 15 minutes to reset your EduSynk password:\n\n"
                                f"{raw_token}\n"
                            ),
                        },
                    )
            except Exception as exc:
                logging.getLogger("uvicorn").warning(f"Password reset email delivery failed: {exc}")
    return {
        "success": True,
        "message": "If an account exists for that email, a password reset token has been generated."
    }


@router.post("/reset-password")
async def reset_password(payload: ResetPasswordSchema):
    db = get_database()
    token_hash = hashlib.sha256(payload.token.encode("utf-8")).hexdigest()
    now_utc = datetime.now(timezone.utc)
    reset_record = await db.password_resets.find_one({
        "tokenHash": token_hash,
        "expiresAt": {"$gt": now_utc},
    })
    if not reset_record:
        raise HTTPException(status_code=400, detail="Invalid or expired password reset token.")

    hashed_pwd = get_password_hash(payload.newPassword)
    await db.users.update_one(
        {"userId": reset_record.get("userId")},
        {"$set": {"password": hashed_pwd}},
    )
    await db.password_resets.delete_many({"userId": reset_record.get("userId")})
    return {"success": True, "message": "Password updated successfully."}
