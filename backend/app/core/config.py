import os
import logging
from typing import List
from pydantic_settings import BaseSettings
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger("uvicorn")

_DEFAULT_DEV_SECRET = "skillnexus_super_secret_key_2026_webcraft"


class Settings(BaseSettings):
    PROJECT_NAME: str = "EduSynk API Engine (Python)"
    VERSION: str = "2.0.0"
    API_V1_STR: str = "/api/v1"

    PORT: int = int(os.getenv("PORT", 5000))
    MONGO_URI: str = os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017/WEBCRAFT")
    DB_NAME: str = "WEBCRAFT"

    ALLOWED_ORIGINS: List[str] = [
        origin.strip()
        for origin in os.getenv(
            "ALLOWED_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
        ).split(",")
        if origin.strip()
    ]

    JWT_SECRET: str = os.getenv("JWT_SECRET", _DEFAULT_DEV_SECRET)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_DAYS: int = 7

    RATE_LIMIT_WINDOW_SECONDS: int = int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", 60))
    RATE_LIMIT_MAX_REQUESTS: int = int(os.getenv("RATE_LIMIT_MAX_REQUESTS", 120))
    AUTH_RATE_LIMIT_MAX_REQUESTS: int = int(os.getenv("AUTH_RATE_LIMIT_MAX_REQUESTS", 20))

    AI_LLM_API_KEY: str = os.getenv("AI_LLM_API_KEY", "")
    AI_MODEL: str = os.getenv("AI_MODEL", "meta/llama-3.1-70b-instruct")
    AI_API_ENDPOINT: str = os.getenv("AI_API_ENDPOINT", "https://integrate.api.nvidia.com/v1/chat/completions")

    # Stripe & Monetization Settings (externalized via env)
    STRIPE_SECRET_KEY: str = os.getenv("STRIPE_SECRET_KEY", "")
    STRIPE_WEBHOOK_SECRET: str = os.getenv("STRIPE_WEBHOOK_SECRET", "")
    PLATFORM_FEE_BPS: int = int(os.getenv("PLATFORM_FEE_BPS", 1000))  # 10.00% platform fee
    PRO_MONTHLY_PRICE_CENTS: int = int(os.getenv("PRO_MONTHLY_PRICE_CENTS", 500))  # $5.00/mo


settings = Settings()

if settings.JWT_SECRET == _DEFAULT_DEV_SECRET:
    logger.warning("Using default development JWT_SECRET. Set JWT_SECRET in environment for production.")
