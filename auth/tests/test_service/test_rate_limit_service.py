import pytest
from unittest.mock import MagicMock, sentinel
from fastapi.security import OAuth2PasswordRequestForm

from auth.services.rateLimiter import RateLimiter
from auth.utils import get_account_key
from auth.models.user import Users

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

@pytest.mark.parametrize(
    "count,ttl,expected_blocked",
    [
        (None, -2, False),  # Key does not exist
        (b"1", 280, False),
        (b"4", 200, False),
        (b"5", 150, True),  # Threshold reached
        (b"6", 100, True),
    ],
)
def test_is_blocked(
    rate_limiter,
    mock_redis,
    count,
    ttl,
    expected_blocked,
):
    pipeline = mock_redis.pipeline.return_value.__enter__.return_value
    pipeline.execute.return_value = (count, ttl)

    blocked, retry_after = rate_limiter.is_blocked(
        key="ratelimit:account:test",
        limit=5,
    )

    assert blocked is expected_blocked
    assert retry_after == max(1, ttl)

@pytest.mark.parametrize("method", ["login", "reset_password"])
@pytest.mark.parametrize("password_correct", [True, False])
def test_account_failure_counter(
        mock_user_repo,
        mock_rate_limiter,
        user_service,
        method,
        password_correct):

    email = "test@example.com"
    key = get_account_key(email)

    mock_user_repo.is_password_correct.return_value = password_correct

    if method == "login":
        user = OAuth2PasswordRequestForm(
            username=email,
            password="test-password",
        )

        repo_method = mock_user_repo.get_access_token
        repo_method.return_value = sentinel.success

        result = user_service.get_access_token(user)

    else:
        user = Users(
            email=email,
            password="new-password",
        )

        repo_method = mock_user_repo.reset_password
        repo_method.return_value = sentinel.success

        result = user_service.reset_password(user, "old-password")

    mock_user_repo.is_password_correct.assert_called_once()

    if password_correct:
        assert result is sentinel.success

        mock_rate_limiter.reset.assert_called_once_with(key)
        mock_rate_limiter.record_failure.assert_not_called()
        repo_method.assert_called_once_with(user)

    else:
        mock_rate_limiter.record_failure.assert_called_once_with(
            key, 300
        )
        mock_rate_limiter.reset.assert_not_called()
        repo_method.assert_not_called()

        if method == "login":
            assert result.access_token is None
        else:
            assert result is False