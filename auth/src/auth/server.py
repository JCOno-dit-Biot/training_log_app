import os
import uvicorn
import redis

from fastapi import FastAPI
from contextlib import asynccontextmanager
from fastapi.middleware.cors import CORSMiddleware
from auth.api.userController import user_controller_router
from auth.services.rateLimiter import RateLimiter

@asynccontextmanager
async def lifespan(app: FastAPI):

    redis_client = redis.Redis.from_url(
        os.environ["REDIS_URL"],
        socket_connect_timeout=1,
        socket_timeout=1,
    )

    app.state.rate_limiter = RateLimiter(redis_client)

    try:
        yield
    finally:
        redis_client.close()

is_dev = os.getenv("ENV") == "dev"

app = FastAPI(
    docs_url="/docs" if is_dev else None,
    redoc_url="/redoc" if is_dev else None,
    openapi_url="/openapi.json" if is_dev else None,
    lifespan=lifespan)

# Allow requests from frontend dev server
origins = [
    "http://localhost",
    "http://localhost:8000",
    "http://app:8000",
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,           # frontend URLs allowed
    allow_credentials=True,
    allow_methods=["*"],             # allow all HTTP methods
    allow_headers=["*"],             # allow all headers
)
app.include_router(user_controller_router, tags=["Users"], prefix= '/auth')

def main():
    uvicorn.run(
        "auth.server:app",
        host="0.0.0.0",
        port=8001,
        reload=False
    )

if __name__ == "__main__":
    main()