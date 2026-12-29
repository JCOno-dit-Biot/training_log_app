from typing import List, Optional
from datetime import datetime
from psycopg2.extras import RealDictCursor
from src.models.analytics import( 
    WeeklyStats,
    AnalyticSummary,
    DogCalendarDay,
    DogDailyActivity,
    LocationHeatPoint,
    SportCount,
    WeeklyDogDistance,
    WeeklyDogTrend,
    SportStats
)
from src.models import Filter
from src.parsers.analytic_parser import parse_weekly_stats, parse_dog_calendar, parse_summary_from_rows
from src.utils.db import build_time_window_clause
from src.utils.calculation_helpers import get_number_weeks
from datetime import datetime

class analytics_repository():

    def __init__(self, connection):
        self._connection = connection

    def get_weekly_stats(self, kennel_id: int, anchor_ts: datetime) -> list[WeeklyStats]:

        # Need two weeks, so:
        # for exclusive upper bound

        with self._connection.cursor(cursor_factory= RealDictCursor) as cur:
            query = """
                    WITH bounds AS (
                    -- anchor_ts can be any timestamp within the "current" week you want to include
                    SELECT
                        DATE_TRUNC('week', %(anchor_ts)s)                 AS this_week_start,  -- Monday 00:00
                        DATE_TRUNC('week', %(anchor_ts)s) - INTERVAL '1 week' AS prev_week_start,
                        DATE_TRUNC('week', %(anchor_ts)s) + INTERVAL '1 week' AS next_week_start  -- exclusive upper bound
                    ),
                    weeks AS (
                    -- generate exactly the two week starts you want to report on
                    SELECT prev_week_start AS week_start FROM bounds
                    UNION ALL
                    SELECT this_week_start FROM bounds
                    ),
                    dogs_weeks AS (
                    SELECT d.id AS dog_id, w.week_start
                    FROM dogs d
                    CROSS JOIN weeks w
                    WHERE d.kennel_id = %(kennel_id)s
                    ),
                    weekly_mileage AS (
                    SELECT
                        ad.dog_id,
                        DATE_TRUNC('week', a.timestamp) AS week_start,
                        SUM(a.distance) AS total_distance_km,
                        AVG(ad.rating) AS average_rating
                    FROM activity_dogs ad
                    JOIN activities a ON ad.activity_id = a.id
                    JOIN bounds b ON a.timestamp >= b.prev_week_start     -- half-open interval
                                AND a.timestamp <  b.next_week_start     -- covers prev week + current week fully
                    GROUP BY ad.dog_id, week_start
                    )
                    SELECT
                    dw.dog_id,
                    dw.week_start,
                    COALESCE(wm.total_distance_km, 0) AS total_distance_km,
                    COALESCE(
                        LAG(total_distance_km) OVER (PARTITION BY dw.dog_id ORDER BY dw.week_start),
                        0
                    ) AS previous_week_distance_km,
                    wm.average_rating AS average_rating,
                    LAG(average_rating) OVER (PARTITION BY dw.dog_id ORDER BY dw.week_start)
                        AS previous_week_average_rating
                    FROM dogs_weeks dw
                    LEFT JOIN weekly_mileage wm
                    ON wm.dog_id = dw.dog_id
                    AND wm.week_start = dw.week_start
                    ORDER BY dw.dog_id, dw.week_start DESC;
                  
                    """
            params = {
                "anchor_ts": anchor_ts,
                "kennel_id": kennel_id
            }
            cur.execute(query, params)
            rows = cur.fetchall()

        return parse_weekly_stats(rows)
    
    def get_weekly_mileage(self, filters: Filter, kennel_id: int):
        where_clause, values = build_time_window_clause(filters, "a", "timestamp")

        with self._connection.cursor(cursor_factory= RealDictCursor) as cur:
            query = f"""
                    SELECT
                        d.id AS dog_id,
                        d.name AS dog_name,
                        date_trunc('week', a.timestamp)::date AS week_start, -- Monday according to ISO 
                        COALESCE(SUM(NULLIF(a.distance, 'NaN'::float8)),0) AS weekly_distance_km
                    FROM activities a
                    JOIN activity_dogs ad ON ad.activity_id = a.id
                    JOIN dogs d           ON d.id = ad.dog_id
                    WHERE
                        d.kennel_id = %s
                    AND {where_clause}
                    GROUP BY
                        d.id,
                        d.name,
                        date_trunc('week', a.timestamp)
                    ORDER BY
                        week_start,
                        dog_name;
            """
            values.insert(0, kennel_id)
            cur.execute(query, values)
            rows = cur.fetchall()
            
            return [WeeklyDogDistance(**row) for row in rows]
        
    def get_weekly_trend_by_sport(self, filters: Filter, kennel_id: int, dog_id: int):
        where_clause, values = build_time_window_clause(filters, "a", "timestamp")

        with self._connection.cursor(cursor_factory= RealDictCursor) as cur:
            query = f"""
                    SELECT
                        d.id AS dog_id,
                        s.id as sport_id,
                        s.display_mode as display_mode,
                        date_trunc('week', a.timestamp)::date AS week_start, -- Monday according to ISO 
                        COALESCE(SUM(NULLIF(a.distance, 'NaN'::float8)),0) AS weekly_distance_km,
                        AVG(NULLIF(ad.rating,'NaN'::float8)) AS avg_rating,
                        AVG(NULLIF(a.speed,'NaN'::float8)) AS avg_speed,
                        COUNT(*) AS activity_count,
                        AVG(
                            NULLIF(a.distance, 'NaN'::float8)
                        ) AS avg_distance_km,
                        AVG(
                            NULLIF(a.distance, 'NaN'::float8)
                            / NULLIF(NULLIF(a.speed, 'NaN'::float8), 0)
                        ) FILTER (
                            WHERE a.speed > 0
                        ) AS avg_duration_hours
                    FROM activities a
                    JOIN activity_dogs ad ON ad.activity_id = a.id
                    JOIN dogs d           ON d.id = ad.dog_id
                    JOIN sports s         ON s.id = a.sport_id
                    WHERE d.kennel_id = %s
                    AND d.id = %s
                    AND {where_clause}
                    GROUP BY
                        d.id,
                        s.id,
                        s.display_mode,
                        date_trunc('week', a.timestamp)
                    ORDER BY
                        week_start;
            """
            values.insert(0, dog_id)
            values.insert(0, kennel_id)
            cur.execute(query, values)
            rows = cur.fetchall()
            
            return [WeeklyDogTrend(**row) for row in rows]
        
    def get_dog_running_per_day(self, start_date, end_date, kennel_id) -> list[DogCalendarDay]:
        with self._connection.cursor(cursor_factory= RealDictCursor) as cur:
            query = """
                    SELECT
                        a.timestamp::date AS date,
                        ad.dog_id
                    FROM activities a
                    JOIN activity_dogs ad ON ad.activity_id = a.id
                    JOIN dogs d on ad.dog_id = d.id
                    WHERE d.kennel_id = %(kennel_id)s
                    AND a.timestamp >= %(start_date)s
                    AND a.timestamp < %(end_date)s
                    """
            # In this query the controller calcluates end day and automatically picks the following day 
            # to include the last day of the month
            params = {
                    "kennel_id": kennel_id,
                    "start_date": start_date,
                    "end_date": end_date,
                }
            cur.execute(query, params)

            rows = cur.fetchall()

        return parse_dog_calendar(rows)
    
    def get_analytic_summary_per_dog(self, filters: Filter, kennel_id: int) -> AnalyticSummary:

        where_clause, values = build_time_window_clause(filters, "a", "timestamp")

        with self._connection.cursor(cursor_factory= RealDictCursor) as cur:
            query = f"""
                    SELECT
                        ad.dog_id          AS dog_id,
                        d.name        AS name,
                        COALESCE(SUM(NULLIF(a.distance, 'NaN'::float8)),0)                AS total_distance_km,
                        COALESCE(
                            SUM(
                                NULLIF(a.distance, 'NaN'::float8)
                                / NULLIF(NULLIF(a.speed, 'NaN'::float8), 0)
                            ) FILTER (WHERE a.speed > 0),
                            0
                        ) AS total_duration_hours,
                        COUNT(*) AS session_count,
                        COUNT(
                            NULLIF(ad.rating, 'NaN'::float8)
                        ) AS rated_session_count,
                        COALESCE(
                            SUM(NULLIF(ad.rating, 'NaN'::float8)),
                            0
                        ) AS rating_sum,
                        MIN(a.timestamp) AS min_date, -- Needed for freq calc in case user does not specify time range
                        MAX(a.timestamp) AS max_date
                        FROM activities a
                        LEFT JOIN activity_dogs ad ON ad.activity_id = a.id
                        JOIN dogs d ON d.id = ad.dog_id
                        JOIN kennels k ON d.kennel_id = k.id
                        WHERE kennel_id = %s
                        AND {where_clause}
                        GROUP BY ad.dog_id, d.name;
                    """
            values.insert(0, kennel_id)
            cur.execute(query, values)
            rows = cur.fetchall()

            
            if not rows:
                return parse_summary_from_rows([], weeks=1.0)
            
            if filters.start_date and filters.end_date:
                min_d, max_d = filters.start_date, filters.end_date
            else:
                min_d = min(r['min_date'] for r in rows if r['min_date'])
                max_d = max(r['max_date'] for r in rows if r['max_date'])

            weeks = get_number_weeks(min_d,max_d)

            return parse_summary_from_rows(rows, weeks)

    def get_dog_daily_activity(
        self,
        filters: Filter,
        kennel_id: int,
        dog_id: int,
    ) -> list[DogDailyActivity]:

        where_clause, values = build_time_window_clause(
            filters, "a", "timestamp"
        )

        with self._connection.cursor(cursor_factory=RealDictCursor) as cur:
            query = f"""
                SELECT
                    a.timestamp::date AS date,
                    COALESCE(
                        SUM(NULLIF(a.distance, 'NaN'::float8)),
                        0
                    ) AS distance_km,
                    COALESCE(
                        SUM(
                            CASE WHEN a.speed > 0 THEN
                                NULLIF(a.distance, 'NaN'::float8)
                                / NULLIF(a.speed, 'NaN'::float8)
                            END
                        ),
                        0
                    ) AS duration_hours,
                    COUNT(*) AS session_count,
                    COUNT(
                        NULLIF(ad.rating, 'NaN'::float8)
                    ) AS rated_session_count,
                    AVG(
                        NULLIF(ad.rating, 'NaN'::float8)
                    ) AS avg_rating
                FROM activities a
                JOIN activity_dogs ad ON ad.activity_id = a.id
                JOIN dogs d ON d.id = ad.dog_id
                WHERE d.kennel_id = %s
                AND d.id = %s
                AND {where_clause}
                GROUP BY a.timestamp::date
                ORDER BY date;
            """

            cur.execute(
                query,
                [kennel_id, dog_id, *values]
            )

            rows = cur.fetchall()

        return [DogDailyActivity(**row) for row in rows]

    def get_activity_heat_map(self, filters: Filter, kennel_id: int) -> list[LocationHeatPoint]:

        where_clause, values = build_time_window_clause(filters, "a", "timestamp")

        with self._connection.cursor(cursor_factory= RealDictCursor) as cur:

            query = f"""
                SELECT 
                    COUNT(*) AS day_count,
                    al.name      AS location_name,
                    al.latitude,
                    al.longitude
                FROM (
                    -- one row per (location, day)
                    SELECT DISTINCT
                        a.location_id,
                        a.timestamp::date AS activity_date
                    FROM activities a
                    JOIN activity_dogs ad ON ad.activity_id = a.id
                    JOIN dogs d ON d.id = ad.dog_id
                    WHERE d.kennel_id = %s
                    AND {where_clause}
                ) AS days
                JOIN activity_locations al
                    ON al.id = days.location_id
                -- filter out any location that does not have gps coords
                WHERE
                    al.latitude IS NOT NULL
                    AND al.longitude IS NOT NULL
                    AND al.latitude BETWEEN -90 AND 90
                    AND al.longitude BETWEEN -180 AND 180
                GROUP BY
                    days.location_id,
                    al.name,
                    al.latitude,
                    al.longitude
                ORDER BY
                    day_count DESC;
                """
            
            values.insert(0, kennel_id)
            cur.execute(query, values)
            rows = cur.fetchall()

            if rows is None or len(rows)==0:
                return []
        
            return [LocationHeatPoint(**row) for row in rows]
        
    def get_sport_counts(self, filters: Filter, kennel_id: int):
        
        where_clause, values = build_time_window_clause(filters, "a", "timestamp")

        with self._connection.cursor(cursor_factory= RealDictCursor) as cur:

            query = f"""
                    SELECT 
                        COUNT(*) as activity_count,
                        s.name as sport_name,
                        s.type as sport_type
                    FROM activities a
                    JOIN sports s on a.sport_id = s.id
                    JOIN activity_dogs ad ON ad.activity_id = a.id
                    JOIN dogs d ON d.id = ad.dog_id
                    WHERE kennel_id = %s
                    AND {where_clause}
                    GROUP BY a.sport_id, s.name, s.type
                    """
            
            values.insert(0, kennel_id)
            cur.execute(query, values)
            rows = cur.fetchall()

        return [SportCount(**row) for row in rows]
    
    def get_sport_stats(self, filters: Filter, kennel_id: int, dog_id: int):

        where_clause, values = build_time_window_clause(filters, "a", "timestamp")

        with self._connection.cursor(cursor_factory= RealDictCursor) as cur:

            query = f"""
                    SELECT 
                        ad.dog_id,
                        s.id AS sport_id,
                        s.name AS sport_name,
                        s.type AS sport_type,
                        s.display_mode as display_mode,
                        SUM(NULLIF(a.distance, 'NaN'::float8)) AS total_distance,
                        AVG(NULLIF(ad.rating,'NaN'::float8)) AS avg_rating,
                        AVG(NULLIF(a.speed,'NaN'::float8)) AS avg_speed,
                        COUNT(*) AS activity_count,
                        AVG(
                            NULLIF(a.distance, 'NaN'::float8)
                        ) AS avg_distance_km,
                        MAX(
                            NULLIF(a.distance, 'NaN'::float8)
                        ) AS max_distance_km,
                        SUM(
                            NULLIF(a.distance, 'NaN'::float8)
                            / NULLIF(NULLIF(a.speed, 'NaN'::float8), 0)
                        ) FILTER (
                            WHERE a.speed > 0
                        ) AS total_duration_hours,
                        AVG(
                            NULLIF(a.distance, 'NaN'::float8)
                            / NULLIF(NULLIF(a.speed, 'NaN'::float8), 0)
                        ) FILTER (
                            WHERE a.speed > 0
                        ) AS avg_duration_hours,

                        MAX(a.timestamp) AS last_activity_at
                    FROM activities a
                    JOIN sports s on a.sport_id = s.id
                    JOIN activity_dogs ad ON ad.activity_id = a.id
                    JOIN dogs d ON d.id = ad.dog_id
                    WHERE kennel_id = %s
                    AND dog_id = %s
                    AND {where_clause}
                    GROUP BY ad.dog_id, s.id, s.name, s.type
                    ORDER BY ad.dog_id, s.name;
                    """
            values.insert(0, dog_id)
            values.insert(0, kennel_id)
            cur.execute(query, values)
            rows = cur.fetchall()

        return [SportStats(**row) for row in rows]