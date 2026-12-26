from pydantic import BaseModel
from datetime import date

class DogCalendarDay(BaseModel):
    date: date
    dog_ids: list[int]

class DogDailyActivity(BaseModel):
    date: date
    distance_km: float
    duration_hours: float
    session_count: int
    rated_session_count: int
    avg_rating: float | None