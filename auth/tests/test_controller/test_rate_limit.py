from redis.exceptions import ConnectionError
from auth.utils import get_account_key

def test_login_rate_limit_exceeded(
    client,
    mock_rate_limiter,
    mock_user_service,
):
    mock_rate_limiter.check.return_value = (False, 42)

    response = client.post(
        "/token",
        data={
            "username": "test@example.com",
            "password": "test-password",
        },
    )

    assert response.status_code == 429
    assert response.headers["Retry-After"] == "42"

    mock_user_service.get_access_token.assert_not_called()
    mock_user_service.get_refresh_token.assert_not_called()

def test_login_rate_limit_custom_ip(client, mock_rate_limiter):
    mock_rate_limiter.check.return_value = (False, 42)

    response = client.post(
        "/token",
        data={
            "username": "test@example.com",
            "password": "test-password",
        },
        headers={"X-Client-IP": "192.0.2.3"},
    )

    assert response.status_code == 429

    mock_rate_limiter.check.assert_called_once_with(
        key="ratelimit:login:192.0.2.3",
        limit=10,
        window_seconds=60,
    )


def test_rate_limiter_unavailable(
    client,
    mock_rate_limiter,
    mock_user_service,
):
    mock_rate_limiter.check.side_effect = ConnectionError(
        "Redis unavailable"
    )

    response = client.post(
        "/token",
        data={
            "username": "test@example.com",
            "password": "test-password",
        },
    )

    assert response.status_code == 503

    mock_user_service.get_access_token.assert_not_called()

def test_invalid_client_ip(client, mock_rate_limiter):
    response = client.post(
        "/token",
        data={
            "username": "test@example.com",
            "password": "test-password",
        },
        headers={"X-Client-IP": "invalid-ip"},
    )

    assert response.status_code == 400

    mock_rate_limiter.check.assert_not_called()


import pytest


@pytest.mark.parametrize(
    "endpoint,key,limit,window",
    [
        ("/token", "login", 10, 60),
        ("/reset-password", "password-change", 5, 60),
        ("/refresh-token", "refresh", 30, 60),
        ("/logout", "logout", 10, 60),
    ],
)
def test_endpoint_rate_limit(
    client,
    mock_rate_limiter,
    endpoint,
    key,
    limit,
    window,
):
    mock_rate_limiter.check.return_value = (False, 30)

    response = client.post(
        endpoint,
        headers={"Authorization": "Bearer test-token"},
        data={
            "username": "test@example.com",
            "password": "test-password",
            "email": "test@example.com",
            "old_password": "old-password",
            "new_password": "new-password",
        }
    )

    assert response.status_code == 429

    mock_rate_limiter.check.assert_called_once_with(
        key=f"ratelimit:{key}:192.0.2.1",
        limit=limit,
        window_seconds=window,
    )

### password fail attempt test


def test_password_fail_rate_limit(
    client,
    mock_rate_limiter,
    mock_user_service
):
    mock_user_service

    response = client.post(
        '/token',
        data={
            "username": "test@example.com",
            "password": "wrong-password",
        }
    )

    assert response.status_code == 429

    mock_rate_limiter.is_blocked.assert_called_once_with(
        get_account_key("test@example.com"),
        limit=5,
    )

    mock_user_service.get_access_token.assert_not_called()
    mock_user_service.get_refresh_token.assert_not_called()
    mock_user_service.register_token_in_session.assert_not_called()

@pytest.mark.parametrize(
    "endpoint,data",
    [
        (
            "/token",
            {
                "username": "test@example.com",
                "password": "test-password",
            },
        ),
        (
            "/reset-password",
            {
                "email": "test@example.com",
                "old_password": "old-password",
                "new_password": "new-password",
            },
        ),
    ],
)
def test_password_fail_rate_limit(
    client,
    endpoint,
    data,
    mock_rate_limiter,
    mock_user_service
):
    mock_rate_limiter.is_blocked.return_value = (True, 60)

    response = client.post(
        endpoint,
        data=data
    )

    assert response.status_code == 429
    assert response.headers["Retry-After"] == "60"

    mock_rate_limiter.is_blocked.assert_called_once_with(
        get_account_key("test@example.com"),
        limit=5,
    )

    mock_user_service.get_access_token.assert_not_called()
    mock_user_service.get_refresh_token.assert_not_called()
    mock_user_service.register_token_in_session.assert_not_called()
    mock_user_service.reset_password.assert_not_called()