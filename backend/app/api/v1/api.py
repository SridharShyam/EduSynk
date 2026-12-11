from fastapi import APIRouter
from app.core.config import settings
from app.api.v1.endpoints import auth, users, skills, search, synergy, exchanges, sessions, reviews, ai, exchange_ws, billing

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(users.router, prefix="/users", tags=["users"])
api_router.include_router(skills.router, prefix="/skills", tags=["skills"])
api_router.include_router(search.router, prefix="/search", tags=["search"])
api_router.include_router(synergy.router, prefix="/synergy", tags=["synergy"])
api_router.include_router(exchanges.router, prefix="/exchanges", tags=["exchanges"])
api_router.include_router(sessions.router, prefix="/sessions", tags=["sessions"])
api_router.include_router(reviews.router, prefix="/reviews", tags=["reviews"])
api_router.include_router(ai.router, prefix="/ai", tags=["ai"])
api_router.include_router(billing.router, prefix="/billing", tags=["billing"])
api_router.include_router(exchange_ws.router, tags=["websocket"])

@api_router.get("/health")
async def health_check():
    return {
        "status": "ok",
        "engine": "FastAPI (Python 3.13)",
        "database": "MongoDB (WEBCRAFT)",
        "version": settings.VERSION,
        "synergyConfigured": settings.SYNERGY_SEMANTIC_RECIPROCAL_POINTS > 0,
        "billingConfigured": bool(
            settings.STRIPE_SECRET_KEY
            and not settings.STRIPE_SECRET_KEY.startswith("sk_test_placeholder")
        ),
    }
