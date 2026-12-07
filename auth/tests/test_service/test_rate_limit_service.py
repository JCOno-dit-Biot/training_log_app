import pytest
from unittest.mock import MagicMock

from auth.services.rateLimiter import RateLimiter

@pytest.fixture
def mock_redis():
    return MagicMock()

@pytest.fixture
def rate_limiter(mock_redis):
    return RateLimiter(mock_redis)

# Unitest the rate limiter itself
@pytest.mark.parametrize(
    "count,ttl,expected_allowed,expected_ttl",
    [
        (1, 60, True, 60),
        (9, 45, True, 45),
        (10, 30, True, 30),
        (11, 25, False, 25),
        (100, 5, False, 5),
        (11, 0, False, 1),
    ],
)
def test_rate_limiter(
    rate_limiter,
    mock_redis,
    count,
    ttl,
    expected_allowed,
    expected_ttl,
):
    script = mock_redis.register_script.return_value
    script.return_value = (count, ttl)

    result = rate_limiter.check(
        key="ratelimit:login:test",
        limit=10,
        window_seconds=60,
    )

    assert result == (expected_allowed, expected_ttl)

    script.assert_called_once_with(
        keys=["ratelimit:login:test"],
        args=[60],
    )