from pydantic import BaseModel
from datetime import date
from typing import List, Optional

class AnalyticSummaryDog(BaseModel):
    dog_id: int
    name: str
    total_distance_km: float
    total_duration_hours: float
    avg_frequency_per_week: float
    avg_rating: float | None
    time_since_last_training: Optional[float] = None
    session_count: int
    rated_session_count: int

class AnalyticSummary(BaseModel):
    total_distance_km: float
    total_duration_hours: float
    avg_frequency_per_week: float
    avg_rating: float | None
    time_since_last_training: Optional[float] = None
    per_dog: List[AnalyticSummaryDog]
    session_count: int
    rated_session_count: int



