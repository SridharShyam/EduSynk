from contextlib import asynccontextmanager
from collections import defaultdict
import time
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.core.config import settings
from app.db.mongodb import connect_to_mongo, close_mongo_connection
from app.api.v1.api import api_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_to_mongo()
    yield
    await close_mongo_connection()


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    lifespan=lifespan
)

# In-memory sliding-window rate limiter store: key -> list[timestamps]
_rate_limit_store: dict[str, list[float]] = defaultdict(list)


@app.middleware("http")
async def security_and_rate_limit_middleware(request: Request, call_next):
    client_ip = request.client.host if request.client else "unknown"
    path = request.url.path
    is_auth_route = path.startswith(f"{settings.API_V1_STR}/auth/")
    limit = settings.AUTH_RATE_LIMIT_MAX_REQUESTS if is_auth_route else settings.RATE_LIMIT_MAX_REQUESTS
    bucket_key = f"{client_ip}:{'auth' if is_auth_route else 'api'}"

    now = time.monotonic()
    window_start = now - settings.RATE_LIMIT_WINDOW_SECONDS
    recent = [ts for ts in _rate_limit_store[bucket_key] if ts > window_start]
    if len(recent) >= limit:
        return JSONResponse(
            status_code=429,
            content={"detail": "Too many requests. Please try again shortly."}
        )
    recent.append(now)
    _rate_limit_store[bucket_key] = recent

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
