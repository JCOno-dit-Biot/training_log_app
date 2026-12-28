import pytest
from dotenv import load_dotenv
import os
from fastapi import FastAPI
from fastapi.testclient import TestClient
from auth.server import app

from auth.api.userController import user_controller_router
from auth.services.userService import UserService
from auth.services.rateLimiter import RateLimiter
from auth.repositories.kennelRepository import KennelRepository
from auth.repositories.userRepository import UserRepository
from unittest.mock import MagicMock

load_dotenv()
print(os.getenv("CI"))
print(f"environment set to {os.getenv("ENV")}")

if os.getenv("CI") != "true":
    print("loading local .env file")
    load_dotenv(dotenv_path='config/.env.test', override= True)

from auth.utils import get_connection

@pytest.fixture(scope="session")
def test_db_conn():
    conn = get_connection()
    yield conn
    conn.close()

@pytest.fixture
def mock_user_service():
    return MagicMock(spec=UserService)

@pytest.fixture
def mock_user_repo():
    return MagicMock(spec=UserRepository)

@pytest.fixture
def mock_kennel_repo():
    return MagicMock(spec=KennelRepository)

@pytest.fixture
def user_service(mock_user_repo, mock_kennel_repo, mock_rate_limiter):
    return UserService(
        user_repository=mock_user_repo,
        kennel_repository=mock_kennel_repo,
        rate_limiter=mock_rate_limiter
    )

@pytest.fixture
def mock_rate_limiter():
    limiter = MagicMock(spec=RateLimiter)
    # ensure regular tests are passing, limiter returns True
    limiter.check.return_value = (True, 60)
    limiter.is_blocked.return_value = (False, 300)
    return limiter

@pytest.fixture
def test_app(mock_user_service, mock_rate_limiter):
    app = FastAPI()
    app.include_router(user_controller_router)
    app.dependency_overrides[UserService] = lambda: mock_user_service
    app.state.rate_limiter = mock_rate_limiter
    return app

@pytest.fixture
def client(test_app):
    with TestClient(
        test_app,
        headers={"X-Client-IP": "192.0.2.1"},
    ) as client:
        yield client