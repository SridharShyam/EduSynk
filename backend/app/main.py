from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.core.config import settings
from app.core.rate_limiter import rate_limiter
from app.db.mongodb import connect_to_mongo, close_mongo_connection
from app.api.v1.api import api_router

logger = logging.getLogger("uvicorn")


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_to_mongo()
    if settings.SYNERGY_SEMANTIC_RECIPROCAL_POINTS == 0:
        logger.warning("SYNERGY_* weights are 0; set them in .env or deployment environment variables.")
    if not settings.STRIPE_SECRET_KEY or settings.STRIPE_SECRET_KEY.startswith("sk_test_placeholder"):
        logger.info("STRIPE_SECRET_KEY is not configured; billing will run in local record mode.")
    yield
    await close_mongo_connection()


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    lifespan=lifespan
)


@app.middleware("http")
async def security_and_rate_limit_middleware(request: Request, call_next):
    if request.method != "OPTIONS":
        client_ip = request.client.host if request.client else "unknown"
        path = request.url.path
        is_auth_route = path.startswith(f"{settings.API_V1_STR}/auth/")
        limit = settings.AUTH_RATE_LIMIT_MAX_REQUESTS if is_auth_route else settings.RATE_LIMIT_MAX_REQUESTS
        bucket_key = f"{client_ip}:{'auth' if is_auth_route else 'api'}"

        allowed = await rate_limiter.is_allowed(bucket_key, limit, settings.RATE_LIMIT_WINDOW_SECONDS)
        if not allowed:
            return JSONResponse(
                status_code=429,
                content={"detail": "Too many requests. Please try again shortly."}
            )

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
    return response


# CORS Setup (restricted to configured origins)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/")
async def root():
    return {
        "name": "EduSynk Backend API (Python FastAPI Engine)",
        "database": "WEBCRAFT (MongoDB)",
        "version": settings.VERSION,
        "documentation": f"{settings.API_V1_STR}/health"
    }
