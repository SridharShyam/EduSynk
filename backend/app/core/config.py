import os
import json
import logging
from typing import Dict, List, Set
from pydantic_settings import BaseSettings
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger("uvicorn")

_DEFAULT_DEV_SECRET = "skillnexus_super_secret_key_2026_webcraft"


class Settings(BaseSettings):
    PROJECT_NAME: str = "EduSynk API Engine (Python)"
    VERSION: str = "2.0.0"
    API_V1_STR: str = "/api/v1"

    PORT: int = int(os.getenv("PORT") or 5000)
    MONGO_URI: str = os.getenv("MONGO_URI") or os.getenv("MONGODB_URI") or "mongodb://127.0.0.1:27017/WEBCRAFT"
    DB_NAME: str = os.getenv("DB_NAME", "WEBCRAFT")

    ALLOWED_ORIGINS: List[str] = [
        origin.strip().rstrip("/")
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

    # Transactional Email (Resend) for password reset
    RESEND_API_KEY: str = os.getenv("RESEND_API_KEY", "")
    EMAIL_FROM: str = os.getenv("EMAIL_FROM", "EduSynk <noreply@edusynk.app>")

    # Synergy Matching Formula Parameters & Weights (externalized via .env)
    SYNERGY_SEMANTIC_RECIPROCAL_POINTS: int = int(os.getenv("SYNERGY_SEMANTIC_RECIPROCAL_POINTS") or 0)
    SYNERGY_SEMANTIC_PARTIAL_POINTS: int = int(os.getenv("SYNERGY_SEMANTIC_PARTIAL_POINTS") or 0)
    SYNERGY_SEMANTIC_BASE_POINTS: int = int(os.getenv("SYNERGY_SEMANTIC_BASE_POINTS") or 0)
    SYNERGY_COSINE_RECIPROCAL_THRESHOLD: float = float(os.getenv("SYNERGY_COSINE_RECIPROCAL_THRESHOLD") or 0.0)
    SYNERGY_COSINE_PARTIAL_THRESHOLD: float = float(os.getenv("SYNERGY_COSINE_PARTIAL_THRESHOLD") or 0.0)
    SYNERGY_SCHEDULE_MATCH_POINTS: int = int(os.getenv("SYNERGY_SCHEDULE_MATCH_POINTS") or 0)
    SYNERGY_SCHEDULE_PARTIAL_POINTS: int = int(os.getenv("SYNERGY_SCHEDULE_PARTIAL_POINTS") or 0)
    SYNERGY_FORMAT_MATCH_POINTS: int = int(os.getenv("SYNERGY_FORMAT_MATCH_POINTS") or 0)
    SYNERGY_FORMAT_PARTIAL_POINTS: int = int(os.getenv("SYNERGY_FORMAT_PARTIAL_POINTS") or 0)
    SYNERGY_TRUST_MAX_POINTS: int = int(os.getenv("SYNERGY_TRUST_MAX_POINTS") or 0)
    SYNERGY_TRUST_HIGH_THRESHOLD: int = int(os.getenv("SYNERGY_TRUST_HIGH_THRESHOLD") or 0)
    REPUTATION_INITIAL_SCORE: int = int(os.getenv("REPUTATION_INITIAL_SCORE") or 0)

    @property
    def SYNERGY_SKILL_SYNONYMS(self) -> Dict[str, Set[str]]:
        raw = os.getenv("SYNERGY_SKILL_SYNONYMS_JSON", "")
        if raw:
            try:
                parsed = json.loads(raw)
                return {k.lower(): set(v) for k, v in parsed.items() if isinstance(v, list)}
            except Exception:
                logger.warning("Invalid SYNERGY_SKILL_SYNONYMS_JSON in .env; using empty synonym map.")
        return {}


settings = Settings()

if settings.JWT_SECRET == _DEFAULT_DEV_SECRET:
    logger.warning("Using default development JWT_SECRET. Set JWT_SECRET in environment for production.")
