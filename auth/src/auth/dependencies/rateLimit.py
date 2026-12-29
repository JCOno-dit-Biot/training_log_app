import logging
import os
from ipaddress import ip_address

from auth.services.rateLimiter import RateLimiter
from auth.utils import get_account_key, ACCOUNT_FAILURE_LIMIT, ACCOUNT_FAILURE_WINDOW

from fastapi import Request, HTTPException, Form
from redis.exceptions import RedisError


logger = logging.getLogger(__name__)

def get_rate_limiter(request: Request) -> RateLimiter:
    return request.app.state.rate_limiter

def get_client_ip(request: Request) -> str:
    if os.getenv("ENV") == "dev":
        # for local dev, the X-Client-IP is not set
        raw_ip = request.client.host if request.client else None
    else:
        raw_ip = request.headers.get("X-Client-IP")

    try:
        return ip_address(raw_ip or "").compressed
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid client IP",
        )

def rate_limit(
    endpoint: str,
    limit: int,
    window_seconds: int = 60,
):
    def dependency(request: Request):

        client_ip = get_client_ip(request)

        # create Redis key
        key = f"ratelimit:{endpoint}:{client_ip}"

        limiter = request.app.state.rate_limiter

        try:
            allowed, ttl = limiter.check(
                key=key,
                limit=limit,
                window_seconds=window_seconds,
            )
        except RedisError:
            logger.exception("Rate limiter unavailable")
            
            # Failing closed
            raise HTTPException(
                status_code=503,
                detail="Authentication temporarily unavailable",
            )

        if not allowed:
            raise HTTPException(
                status_code=429,
                detail="Too many requests",
                headers={"Retry-After": str(ttl)},
            )

    return dependency

def check_account_limit(request: Request, email: str):
    key = get_account_key(email)
    limiter = get_rate_limiter(request)

    try:
        blocked, ttl = limiter.is_blocked(
            key,
            limit=ACCOUNT_FAILURE_LIMIT,
        )
    except RedisError:
        logger.exception("Rate limiter unavailable")

        raise HTTPException(
            status_code=503,
            detail="Authentication temporarily unavailable",
        )

    if blocked:
        raise HTTPException(
            status_code=429,
            detail="Too many authentication attempts",
            headers={"Retry-After": str(ttl)},
        )

def login_account_limit(
    request: Request,
    username: str = Form(...),
):
    check_account_limit(request, username)


def password_change_account_limit(
    request: Request,
    email: str = Form(...),
):
    check_account_limit(request, email)