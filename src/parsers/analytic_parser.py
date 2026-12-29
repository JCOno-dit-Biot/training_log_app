from pydantic import ValidationError
from collections import defaultdict
from src.models.analytics import WeeklyStats, DogCalendarDay, AnalyticSummaryDog, AnalyticSummary
from datetime import date

def parse_weekly_stats(rows: list[dict]) -> list[WeeklyStats]:
    latest_by_dog = {}

    for row in rows:
        dog_id = row["dog_id"]
        if dog_id not in latest_by_dog:
            latest_by_dog[dog_id] = WeeklyStats.model_validate(row)

    return list(latest_by_dog.values())

def parse_dog_calendar(rows: list[dict]) -> list[DogCalendarDay]:
    grouped = defaultdict(set)
    for row in rows:
        grouped[row["date"]].add(row["dog_id"])

    return [
        DogCalendarDay(date=dt, dog_ids=sorted(dog_ids))
        for dt, dog_ids in sorted(grouped.items())
    ]

def parse_summary_from_rows(
        rows: list[dict],
        weeks: float,
    ) -> AnalyticSummary:

    per_dog = [
        parse_dog_summary_from_row(row, weeks)
        for row in rows
    ]

    total_sessions = sum(d.session_count for d in per_dog)
    rated_sessions = sum(d.rated_session_count for d in per_dog)
    rating_sum = sum(r["rating_sum"] for r in rows)

    return AnalyticSummary(
        total_distance_km=sum(
            d.total_distance_km for d in per_dog
        ),
        total_duration_hours=sum(
            d.total_duration_hours for d in per_dog
        ),
        avg_frequency_per_week=total_sessions / weeks,
        avg_rating=(
            rating_sum / rated_sessions
            if rated_sessions
            else None
        ),
        per_dog=per_dog,
        time_since_last_training=min(
            (
                d.time_since_last_training
                for d in per_dog
                if d.time_since_last_training is not None
            ),
            default=None,
        ),
        session_count=total_sessions,
        rated_session_count=rated_sessions,
    )

def parse_dog_summary_from_row(
        r: dict,
        weeks: float,
    ) -> AnalyticSummaryDog:

    session_count = r["session_count"]
    rated_session_count = r["rated_session_count"]

    return AnalyticSummaryDog(
        dog_id=r["dog_id"],
        name=r["name"],
        total_distance_km=r["total_distance_km"],
        total_duration_hours=r["total_duration_hours"],
        avg_frequency_per_week=session_count / weeks,
        avg_rating=(
            r["rating_sum"] / rated_session_count
            if rated_session_count
            else None
        ),
        time_since_last_training=(
            (date.today() - r["max_date"].date()).days
        ),
        session_count=session_count,
        rated_session_count=rated_session_count,
    )
    