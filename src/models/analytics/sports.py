from pydantic import BaseModel, model_validator
from datetime import datetime
from typing import Optional
from src.models.sport import SportType
import src.utils.calculation_helpers as ch

class MostPracticedSport(BaseModel):
    sport: str
    count: int

class SportCount(BaseModel):
    sport_name: str
    sport_type: SportType
    activity_count: int

class SportStats(BaseModel):
    dog_id: int
    sport_name: str
    sport_id: int
    sport_type: str
    display_mode: str
    total_distance: float | None
    avg_rating: float | None
    avg_speed: float | None
    avg_pace: Optional[str] = None
    activity_count: Optional[float] = 0
    avg_distance_km: float | None
    max_distance_km: float | None
    total_duration_hours: float | None
    avg_duration_hours: float | None
    last_activity_at: datetime
    
    @model_validator(mode="after")
    def calculate_pace_if_pace_mode(self):
        # calculate pace from speed if not provided
        if self.avg_speed and self.display_mode == 'pace':
            self.avg_pace = ch.calculate_pace_from_speed(self.avg_speed)

        return self
