import asyncio
import hashlib
import hmac
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import settings
from app.core.rate_limiter import SlidingWindowRateLimiter
from app.services.synergy_service import SynergyEngine
from app.api.v1.endpoints.billing import _verify_stripe_signature, _validate_redirect_url
from fastapi import HTTPException
import pytest


def test_rate_limiter_enforces_limit_and_evicts_old_buckets():
    limiter = SlidingWindowRateLimiter(max_memory_buckets=3)

    async def run():
        assert await limiter.is_allowed("ip1:api", limit=2, window_seconds=60) is True
        assert await limiter.is_allowed("ip1:api", limit=2, window_seconds=60) is True
        assert await limiter.is_allowed("ip1:api", limit=2, window_seconds=60) is False

        # Trigger bounded eviction beyond max_memory_buckets=3
        for idx in range(4):
            await limiter.is_allowed(f"extra_{idx}:api", limit=2, window_seconds=60)
        assert len(limiter._memory_store) <= 3

    asyncio.run(run())


def test_synergy_engine_scores_reciprocal_higher_than_one_way(monkeypatch):
    monkeypatch.setattr(settings, "SYNERGY_SEMANTIC_RECIPROCAL_POINTS", 50)
    monkeypatch.setattr(settings, "SYNERGY_SEMANTIC_PARTIAL_POINTS", 30)
    monkeypatch.setattr(settings, "SYNERGY_SEMANTIC_BASE_POINTS", 15)
    monkeypatch.setattr(settings, "SYNERGY_COSINE_RECIPROCAL_THRESHOLD", 0.3)
    monkeypatch.setattr(settings, "SYNERGY_COSINE_PARTIAL_THRESHOLD", 0.2)
    monkeypatch.setattr(settings, "SYNERGY_SCHEDULE_MATCH_POINTS", 20)
    monkeypatch.setattr(settings, "SYNERGY_SCHEDULE_PARTIAL_POINTS", 12)
    monkeypatch.setattr(settings, "SYNERGY_FORMAT_MATCH_POINTS", 15)
    monkeypatch.setattr(settings, "SYNERGY_FORMAT_PARTIAL_POINTS", 10)
    monkeypatch.setattr(settings, "SYNERGY_TRUST_MAX_POINTS", 15)
    monkeypatch.setattr(settings, "SYNERGY_TRUST_HIGH_THRESHOLD", 13)

    student_a = {
        "userId": "u1",
        "teachSkills": [{"skillId": "python"}],
        "learnSkills": [{"skillId": "figma"}],
        "availability": "Evenings",
        "preferredFormat": "Online Live Sessions",
        "reputationScore": 95,
    }
    reciprocal_b = {
        "userId": "u2",
        "teachSkills": [{"skillId": "figma"}],
        "learnSkills": [{"skillId": "python"}],
        "availability": "Evenings",
        "preferredFormat": "Online Live Sessions",
        "reputationScore": 95,
    }
    one_way_c = {
        "userId": "u3",
        "teachSkills": [{"skillId": "figma"}],
        "learnSkills": [{"skillId": "guitar"}],
        "availability": "Weekends",
        "preferredFormat": "In-Person",
        "reputationScore": 50,
    }

    engine = SynergyEngine()
    reciprocal_res = engine.evaluate(student_a, reciprocal_b)
    one_way_res = engine.evaluate(student_a, one_way_c)

    assert reciprocal_res["score"] > one_way_res["score"]
    assert reciprocal_res["isMutual"] is True
    assert one_way_res["isMutual"] is False


def test_stripe_webhook_signature_verification():
    secret = "whsec_test_secret_123"
    payload = b'{"type":"checkout.session.completed"}'
    ts = "1700000000"
    sig = hmac.new(secret.encode("utf-8"), f"{ts}.".encode("utf-8") + payload, hashlib.sha256).hexdigest()

    assert _verify_stripe_signature(payload, f"t={ts},v1={sig}", secret) is True
    assert _verify_stripe_signature(payload, f"t={ts},v1=bad_signature", secret) is False
    assert _verify_stripe_signature(payload, "", secret) is False


def test_billing_redirect_url_allowlist():
    allowed = _validate_redirect_url("http://localhost:3000/?billing=success")
    assert allowed == "http://localhost:3000/?billing=success"

    with pytest.raises(HTTPException) as exc:
        _validate_redirect_url("https://evil.example.com/phish")
    assert exc.value.status_code == 400
