from collections import defaultdict
from datetime import datetime, timedelta, timezone
import time
from typing import Optional
from app.db.mongodb import get_database


class SlidingWindowRateLimiter:
    """Rate limiter backed by MongoDB when connected, with bounded in-memory fallback."""

    def __init__(self, max_memory_buckets: int = 2000):
        self._max_memory_buckets = max_memory_buckets
        self._memory_store: dict[str, list[float]] = defaultdict(list)

    def _check_memory(self, bucket_key: str, limit: int, window_seconds: int) -> bool:
        now = time.monotonic()
        window_start = now - window_seconds
        recent = [ts for ts in self._memory_store.get(bucket_key, []) if ts > window_start]
        if len(recent) >= limit:
            self._memory_store[bucket_key] = recent
            return False

        recent.append(now)
        self._memory_store[bucket_key] = recent

        if len(self._memory_store) > self._max_memory_buckets:
            # Prune expired or oldest buckets to keep memory bounded
            stale_keys = [
                k for k, timestamps in self._memory_store.items()
                if not timestamps or timestamps[-1] <= window_start
            ]
            for k in stale_keys:
                del self._memory_store[k]
            while len(self._memory_store) > self._max_memory_buckets:
                oldest_key = next(iter(self._memory_store))
                del self._memory_store[oldest_key]

        return True

    async def is_allowed(self, bucket_key: str, limit: int, window_seconds: int) -> bool:
        try:
            db = get_database()
        except Exception:
            db = None

        if db is None:
            return self._check_memory(bucket_key, limit, window_seconds)

        now_utc = datetime.now(timezone.utc)
        window_bucket = int(now_utc.timestamp() // max(1, window_seconds))
        doc_id = f"{bucket_key}:{window_bucket}"
        expires_at = now_utc + timedelta(seconds=window_seconds * 2)

        try:
            res = await db.rate_limits.find_one_and_update(
                {"_id": doc_id},
                {
                    "$inc": {"count": 1},
                    "$setOnInsert": {"expiresAt": expires_at},
                },
                upsert=True,
                return_document=True,
            )
            current_count = int((res or {}).get("count", 1))
            return current_count <= limit
        except Exception:
            return self._check_memory(bucket_key, limit, window_seconds)


rate_limiter = SlidingWindowRateLimiter()
