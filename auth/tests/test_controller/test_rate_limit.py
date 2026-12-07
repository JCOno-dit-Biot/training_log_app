from redis.exceptions import ConnectionError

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
        ("/validate", "validate", 60, 60),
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
        } if endpoint != "/validate" else None,
        json={"token": "test-token"}
        if endpoint == "/validate" else None,
    )

    assert response.status_code == 429

    mock_rate_limiter.check.assert_called_once_with(
        key=f"ratelimit:{key}:192.0.2.1",
        limit=limit,
        window_seconds=window,
    )