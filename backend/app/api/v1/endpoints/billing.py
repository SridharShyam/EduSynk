from datetime import datetime, timezone
import hashlib
import hmac
import json
from typing import Literal, Optional
from urllib.parse import urlparse
import uuid
from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
import httpx
from pydantic import BaseModel, Field
from app.core.config import settings
from app.core.security import get_current_user
from app.repositories.base_repository import BaseRepository, users_repo

router = APIRouter()
payments_repo = BaseRepository("payments", id_fields=("paymentId", "id"))


class CheckoutRequestSchema(BaseModel):
    kind: Literal["pro_subscription", "mentorship_escrow"]
    mentorId: Optional[str] = Field(None, max_length=80)
    exchangeId: Optional[str] = Field(None, max_length=80)
    hours: int = Field(1, ge=1, le=20)
    successUrl: str = Field("http://localhost:3000/?billing=success", max_length=300)
    cancelUrl: str = Field("http://localhost:3000/?billing=cancelled", max_length=300)


def _validate_redirect_url(url: str) -> str:
    parsed = urlparse(url.strip())
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise HTTPException(status_code=400, detail="Invalid checkout redirect URL.")
    origin = f"{parsed.scheme}://{parsed.netloc}".rstrip("/")
    if origin not in settings.ALLOWED_ORIGINS:
        raise HTTPException(status_code=400, detail="Checkout redirect origin is not allowlisted.")
    return url.strip()


def _verify_stripe_signature(payload_bytes: bytes, sig_header: str, secret: str) -> bool:
    if not sig_header or not secret:
        return False
    parts = {}
    for item in sig_header.split(","):
        if "=" in item:
            k, v = item.split("=", 1)
            parts[k.strip()] = v.strip()
    timestamp = parts.get("t")
    v1_sig = parts.get("v1")
    if not timestamp or not v1_sig:
        return False
    signed_payload = f"{timestamp}.".encode("utf-8") + payload_bytes
    expected = hmac.new(secret.encode("utf-8"), signed_payload, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, v1_sig)


@router.get("/history")
async def get_billing_history(current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("userId")
    records = await payments_repo.find_many(
        {"$or": [{"payerId": user_id}, {"mentorId": user_id}]}
    )
    return {"success": True, "results": len(records), "data": records}


@router.post("/checkout-session", status_code=status.HTTP_201_CREATED)
async def create_checkout_session(
    payload: CheckoutRequestSchema,
    idempotency_key: Optional[str] = Header(None, alias="Idempotency-Key"),
    current_user: dict = Depends(get_current_user),
):
    payer_id = current_user.get("userId")
    safe_success_url = _validate_redirect_url(payload.successUrl)
    safe_cancel_url = _validate_redirect_url(payload.cancelUrl)
    idem_key = (idempotency_key or uuid.uuid4().hex)[:128]

    # Idempotency check: return existing payment if key already processed
    existing = await payments_repo.find_one({"idempotencyKey": idem_key, "payerId": payer_id})
    if existing:
        return {"success": True, "data": existing}

    if payload.kind == "pro_subscription":
        amount_cents = settings.PRO_MONTHLY_PRICE_CENTS
        platform_fee_cents = amount_cents
        mentor_payout_cents = 0
        escrow_status = "settled"
        description = "EduSynk Pro Monthly Membership"
    else:
        if not payload.mentorId:
            raise HTTPException(status_code=400, detail="mentorId is required for mentorship escrow.")
        if payload.mentorId == payer_id:
            raise HTTPException(status_code=400, detail="Cannot pay yourself for mentorship.")
        mentor = await users_repo.get_by_key_or_404(payload.mentorId, not_found_detail="Mentor not found.")
        hourly_rate_usd = int(mentor.get("hourlyRate", 0) or 0)
        if hourly_rate_usd <= 0:
            raise HTTPException(status_code=400, detail="Selected mentor has not enabled paid 1-way sessions.")
        amount_cents = hourly_rate_usd * 100 * payload.hours
        platform_fee_cents = round((amount_cents * settings.PLATFORM_FEE_BPS) / 10000)
        mentor_payout_cents = amount_cents - platform_fee_cents
        escrow_status = "held"
        description = f"EduSynk 1-Way Mentorship ({payload.hours}h with {mentor.get('name', 'Mentor')})"

    checkout_url = None
    stripe_session_id = None

    # Call Stripe Checkout Sessions API when STRIPE_SECRET_KEY is configured
    if settings.STRIPE_SECRET_KEY and not settings.STRIPE_SECRET_KEY.startswith("sk_test_placeholder"):
        async with httpx.AsyncClient(timeout=10.0) as client:
            stripe_res = await client.post(
                "https://api.stripe.com/v1/checkout/sessions",
                auth=(settings.STRIPE_SECRET_KEY, ""),
                headers={"Idempotency-Key": idem_key},
                data={
                    "mode": "payment",
                    "success_url": safe_success_url,
                    "cancel_url": safe_cancel_url,
                    "line_items[0][price_data][currency]": "usd",
                    "line_items[0][price_data][unit_amount]": str(amount_cents),
                    "line_items[0][price_data][product_data][name]": description,
                    "line_items[0][quantity]": "1",
                    "metadata[payerId]": payer_id,
                    "metadata[kind]": payload.kind,
                    "metadata[mentorId]": payload.mentorId or "",
                    "metadata[exchangeId]": payload.exchangeId or "",
                },
            )
            if stripe_res.status_code >= 400:
                raise HTTPException(status_code=502, detail="Payment gateway rejected checkout session.")
            stripe_data = stripe_res.json()
            stripe_session_id = stripe_data.get("id")
            checkout_url = stripe_data.get("url")

    payment_doc = {
        "paymentId": f"pay_{uuid.uuid4().hex[:12]}",
        "idempotencyKey": idem_key,
        "payerId": payer_id,
        "mentorId": payload.mentorId,
        "exchangeId": payload.exchangeId,
        "kind": payload.kind,
        "description": description,
        "amountCents": amount_cents,
        "platformFeeCents": platform_fee_cents,
        "mentorPayoutCents": mentor_payout_cents,
        "currency": "usd",
        "escrowStatus": escrow_status,
        "stripeSessionId": stripe_session_id,
        "checkoutUrl": checkout_url,
        "mode": "stripe" if stripe_session_id else "sandbox",
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
    created = await payments_repo.insert(payment_doc)

    if payload.kind == "pro_subscription" and not stripe_session_id:
        await users_repo.update_by_key(payer_id, {"$set": {"plan": "pro"}})

    return {"success": True, "data": created}


@router.post("/escrow/{payment_id}/release")
async def release_escrow(payment_id: str, current_user: dict = Depends(get_current_user)):
    payment = await payments_repo.get_by_key_or_404(payment_id, not_found_detail="Payment record not found.")
    user_id = current_user.get("userId")
    if payment.get("payerId") != user_id and current_user.get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the payer or admin can release escrow.")
    if payment.get("escrowStatus") != "held":
        raise HTTPException(status_code=400, detail=f"Escrow is already {payment.get('escrowStatus')}.")

    updated = await payments_repo.update_by_key(
        payment_id,
        {"$set": {"escrowStatus": "released", "releasedAt": datetime.now(timezone.utc).isoformat()}},
        not_found_detail="Payment record not found.",
    )
    return {"success": True, "data": updated}


@router.post("/webhook")
async def stripe_webhook(
    request: Request,
    stripe_signature: Optional[str] = Header(None, alias="Stripe-Signature"),
):
    raw_body = await request.body()
    if settings.STRIPE_WEBHOOK_SECRET:
        if not _verify_stripe_signature(raw_body, stripe_signature or "", settings.STRIPE_WEBHOOK_SECRET):
            raise HTTPException(status_code=400, detail="Invalid Stripe webhook signature.")

    try:
        event = json.loads(raw_body.decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid webhook JSON payload.")

    event_type = event.get("type")
    data_obj = event.get("data", {}).get("object", {})
    if event_type == "checkout.session.completed":
        metadata = data_obj.get("metadata", {})
        payer_id = metadata.get("payerId")
        if metadata.get("kind") == "pro_subscription" and payer_id:
            await users_repo.update_by_key(payer_id, {"$set": {"plan": "pro"}})

    return {"received": True}
