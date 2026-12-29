import hashlib
import psycopg2
from auth.config import settings

ACCOUNT_FAILURE_LIMIT = 5
ACCOUNT_FAILURE_WINDOW = 300

def get_connection():
    db_url = (
        settings.TEST_DATABASE_URL
        if settings.ENV == "test"
        else settings.DATABASE_URL
    )
    return psycopg2.connect(db_url)


def get_account_key(email: str) -> str:
    normalized_email = email.strip().lower()

    email_hash = hashlib.sha256(
        normalized_email.encode()
    ).hexdigest()

    return f"ratelimit:account:{email_hash}"