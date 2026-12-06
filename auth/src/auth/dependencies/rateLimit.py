import logging
import os
from ipaddress import ip_address

from fastapi import Request, HTTPException
from redis.exceptions import RedisError


logger = logging.getLogger(__name__)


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