from pydantic import BaseModel, model_validator
from datetime import date
from typing import Optional
from enum import Enum
import src.utils.calculation_helpers as ch

class Trend(str, Enum):
    up = "up"
    down = "down"
    same = "same"

class WeeklyStats(BaseModel):
    dog_id: int
    week_start: date
    total_distance_km: float
    previous_week_distance_km: Optional[float] = None
    average_rating: Optional[float] = None
    previous_week_average_rating: Optional[float] = None
    trend_distance: Optional[Trend] = None  
    trend_rating: Optional[Trend] = None 

    @model_validator(mode="after")
    def compute_trends(self) -> "WeeklyStats":
        # Distance trend with 0.5 km threshold
        diff_distance = self.total_distance_km - (self.previous_week_distance_km or 0)
        if abs(diff_distance) <= 0.5:
            self.trend_distance = Trend.same
        elif diff_distance > 0.5:
            self.trend_distance = Trend.up
        else:
            self.trend_distance = Trend.down

        # Rating trend with 0.2 rating units threshold
        if self.average_rating is None or self.previous_week_average_rating is None:
            self.trend_rating = None
        else:
            diff = self.average_rating - self.previous_week_average_rating
            if abs(diff) <= 0.2:
                self.trend_rating = Trend.same
            elif diff > 0.2:
                self.trend_rating = Trend.up
            else:
                self.trend_rating = Trend.down


        return self
    
class WeeklyDogDistance(BaseModel):
    week_start: date
    dog_id: int
    dog_name: str
    weekly_distance_km: float

class WeeklyDogTrend(BaseModel):
    week_start: date
    dog_id: int
    sport_id: int
    display_mode: str
    weekly_distance_km: float
    avg_pace: Optional[str] = None
    avg_rating: Optional[float] = None
    avg_speed: Optional[float] = None
    activity_count: int = 0
    avg_distance_km: float | None
    avg_duration_hours: float | None

    @model_validator(mode="after")
    def calculate_pace_if_pace_mode(self):
        # calculate pace from speed if not provided
        if self.avg_speed and self.display_mode == 'pace':
            self.avg_pace = ch.calculate_pace_from_speed(self.avg_speed)

        return self