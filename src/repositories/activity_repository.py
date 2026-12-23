from src.models.runner import Runner
from src.models.activity import Activity, ActivityLaps, ActivityCreate, ActivityDogsUpdate, ActivityHeat
from src.models.weather import Weather
from src.parsers.activity_parser import parse_activity_from_row
from .abstract_repository import abstract_repository
from typing import List, Optional
from psycopg2.extras import RealDictCursor
from src.utils.pagination import paginate_results
from src.utils.db import build_conditions
from src.utils.db import sanitize_update_dict, build_update_set_clause
from src.constants import UPDATE_ALLOWED_FIELDS_ACTIVITY

class activity_repository(abstract_repository):

    def __init__(self, connection):
        self._connection = connection

    def get_by_name(self, name):
        return super().get_by_name(name)
    
    def get_all(self, kennel_id: int, filters, limit: int = 10, offset: int = 0) -> List[Runner]:

        where_clause, values = build_conditions(filters)

        try:
            with self._connection.cursor(cursor_factory= RealDictCursor) as cur:
                query = f""" 
                        SELECT 
                            a.*, 
                            r.name AS runner_name,
                            r.id AS runner_id,
                            s.id AS sport_id,
                            s.name AS sport_name,
                            k.name AS kennel_name,
                            s.type AS sport_type,
                            k.id as kennel_id,
                            w.temperature, w.humidity, w.condition,
                            l.name AS location,
                            COUNT(DISTINCT ac.id) as comment_count,

                            -- exist statement to indicate existing heat data
                            EXISTS (
                                SELECT 1
                                FROM activity_dogs ad2
                                LEFT JOIN activity_dog_temperature_measurements tm
                                    ON tm.activity_dog_id = ad2.id
                                WHERE ad2.activity_id = a.id
                                AND tm.id IS NOT NULL
                            ) AS has_heat_data,
                            
                            -- Aggregate dogs
                            json_agg(DISTINCT jsonb_build_object(
                                'id', d.id,
                                'name', d.name,
                                'breed', d.breed,
                                'date_of_birth', d.date_of_birth,
                                'rating', ad.rating
                            )) FILTER (WHERE d.id IS NOT NULL) AS dogs,

                            -- Aggregate laps (only if workout is true)
                            json_agg(DISTINCT jsonb_build_object(
                                'lap_number', wl.lap_number,
                                'speed', wl.speed,
                                'lap_time', wl.lap_time,
                                'lap_distance', wl.lap_distance,
                                'lap_type',  wl.lap_type
                            )) FILTER (WHERE wl.id IS NOT NULL) AS laps
                        FROM activities a
                        JOIN runners r ON a.runner_id = r.id
                        JOIN sports s ON a.sport_id = s.id
                        JOIN kennels k ON r.kennel_id = k.id
                        LEFT JOIN activity_dogs ad ON a.id = ad.activity_id
                        LEFT JOIN dogs d ON ad.dog_id = d.id
                        LEFT JOIN workout_laps wl ON wl.activity_id = a.id
                        LEFT JOIN weather_entries w ON w.activity_id = a.id
                        LEFT JOIN activity_comments ac ON ac.activity_id = a.id
                        LEFT JOIN activity_locations l ON a.location_id = l.id
                        WHERE r.kennel_id = %s AND {where_clause}
                        GROUP BY 
                        a.id, a.runner_id, a.sport_id, a.timestamp, a.location_id,
                        a.workout, a.speed, a.distance,
                        r.name, r.id, s.id, s.name, s.type, k.name, k.id,
                        w.temperature, w.humidity, w.condition,
                        l.name
                        ORDER BY a.timestamp DESC
                        LIMIT %s OFFSET %s;
                    """
            
                values.insert(0, kennel_id)
                values.extend([limit,offset])

                cur.execute(query, values)
                activities = []
                for row in cur.fetchall():
                    activity = parse_activity_from_row(row)
                    activities.append(activity)

            return activities
        except Exception as e:
            print(f"Select failed: {e}")
            self._connection.rollback()
            return None
    
    def get_by_id(self, activity_id: int) -> Optional[Activity]:
        with self._connection.cursor(cursor_factory= RealDictCursor) as cur:
            query = """
                        SELECT 
                            a.*, 
                            r.name AS runner_name,
                            r.id AS runner_id,
                            s.id AS sport_id,
                            s.name AS sport_name,
                            s.type AS sport_type,
                            k.name AS kennel_name,
                            k.id as kennel_id,
                            w.temperature, w.humidity, w.condition,
                            l.name AS location,
                            COUNT(DISTINCT ac.id) as comment_count,

                            -- exist statement to indicate existing heat data
                            EXISTS (
                                SELECT 1
                                FROM activity_dogs ad2
                                LEFT JOIN activity_dog_temperature_measurements tm
                                    ON tm.activity_dog_id = ad2.id
                                WHERE ad2.activity_id = a.id
                                AND tm.id IS NOT NULL
                            ) AS has_heat_data,

                            -- Aggregate dogs
                            json_agg(DISTINCT jsonb_build_object(
                                'id', d.id,
                                'name', d.name,
                                'breed', d.breed,
                                'date_of_birth', d.date_of_birth,
                                'rating', ad.rating
                            )) FILTER (WHERE d.id IS NOT NULL) AS dogs,

                            -- Aggregate laps (only if workout is true)
                            json_agg(DISTINCT jsonb_build_object(
                                'lap_number', wl.lap_number,
                                'speed', wl.speed,
                                'lap_time', wl.lap_time,
                                'lap_distance', wl.lap_distance,
                                'lap_type',  wl.lap_type
                            )) FILTER (WHERE wl.id IS NOT NULL) AS laps
                        FROM activities a
                        JOIN runners r ON a.runner_id = r.id
                        JOIN sports s ON a.sport_id = s.id
                        JOIN kennels k ON r.kennel_id = k.id
                        LEFT JOIN activity_dogs ad ON a.id = ad.activity_id
                        LEFT JOIN dogs d ON ad.dog_id = d.id
                        LEFT JOIN workout_laps wl ON wl.activity_id = a.id
                        LEFT JOIN weather_entries w ON w.activity_id = a.id
                        LEFT JOIN activity_comments ac ON ac.activity_id = a.id
                        LEFT JOIN activity_locations l ON a.location_id = l.id
                        WHERE a.id = %s
                        GROUP BY 
                        a.id, a.runner_id, a.sport_id, a.timestamp, a.location_id,
                        a.workout, a.speed, a.distance,
                        r.name, r.id, s.id, s.name, s.type, k.name, k.id, w.temperature, w.humidity, w.condition, l.name
                    """
            cur.execute(query, (activity_id,))
            row = cur.fetchone()
        return parse_activity_from_row(row)
    
    def get_total_count(self, kennel_id, filters):
        where_clause, values = build_conditions(filters)
        try:
            with self._connection.cursor(cursor_factory= RealDictCursor) as cur:
                #must count dictinct because of the join on activity dogs
                query = f"""
                SELECT COUNT(DISTINCT a.id) FROM activities a
                JOIN runners r ON a.runner_id = r.id
                LEFT JOIN activity_dogs ad ON a.id = ad.activity_id
                LEFT JOIN activity_locations l ON a.location_id = l.id
                WHERE r.kennel_id = %s AND {where_clause};
                """
                values.insert(0, kennel_id)

                cur.execute(query, values)
                count = cur.fetchone()["count"]
            return count
        except Exception as e:
            print(f"Select failed: {e}")
            self._connection.rollback()
            return None
        
    def get_heat_data_by_activity_id(self, activity_id: int) -> ActivityHeat | None:
        with self._connection.cursor(cursor_factory= RealDictCursor) as cur:
            try:
                query = """
                    SELECT 
                        a.id AS activity_id,

                        json_agg(
                            jsonb_build_object(
                                'activity_dog_id', ad.id,
                                'dog_id', ad.dog_id,
                                'rating', ad.rating,
                                'cooling_method', ho.cooling_method,

                                'temperatures', COALESCE((
                                    SELECT json_agg(
                                        jsonb_build_object(
                                            'id', tm.id,
                                            'phase', tm.phase,
                                            'recovery_minute', tm.recovery_minute,
                                            'temperature_c', tm.temperature_c,
                                            'measurement_method', tm.measurement_method
                                        )
                                        ORDER BY tm.phase, tm.recovery_minute NULLS FIRST
                                    )
                                    FROM activity_dog_temperature_measurements tm
                                    WHERE tm.activity_dog_id = ad.id
                                ), '[]'::json)
                            )
                        ) FILTER (WHERE ad.id IS NOT NULL) AS dogs

                    FROM activities a
                    LEFT JOIN activity_dogs ad ON ad.activity_id = a.id
                    LEFT JOIN dogs d ON d.id = ad.dog_id
                    LEFT JOIN activity_dog_heat_observations ho ON ho.activity_dog_id = ad.id

                    WHERE a.id = %s

                    GROUP BY a.id;
                """
                cur.execute(query, (activity_id,))
                row = cur.fetchone()
                activity_heat_data = ActivityHeat(**row)
                return activity_heat_data
            except Exception as e:
                print(e)
                self._connection.rollback()
                return None


    def create(self, activity: ActivityCreate) -> int:
        with self._connection.cursor(cursor_factory= RealDictCursor) as cur:
            try:
                query = """
                    INSERT INTO activities (
                        runner_id, sport_id, timestamp, location_id, workout, speed, distance
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s)
                    RETURNING id
                    """
                cur.execute(query, (
                    activity.runner_id,
                    activity.sport_id,
                    activity.timestamp,
                    activity.location_id,
                    activity.workout,
                    activity.speed,
                    activity.distance,
                    )
                )
                activity_id = cur.fetchone()['id']

                for dog in activity.dogs:
                    cur.execute("""
                        INSERT INTO activity_dogs (activity_id, dog_id, rating)
                        VALUES (%s, %s, %s)
                        RETURNING id
                    """, (activity_id, dog.dog_id, dog.rating)) #this assumes dogs have their id set, they should from the frontend

                    activity_dog_id = cur.fetchone()["id"]
                    if dog.cooling_method:
                        cur.execute(
                            """
                            INSERT INTO activity_dog_heat_observations (activity_dog_id, cooling_method)
                            VALUES (%s, %s)
                            """,
                            (activity_dog_id, dog.cooling_method.lower()),
                        )
                    
                    for temp in dog.temperatures:
                        cur.execute(
                            """
                            INSERT INTO activity_dog_temperature_measurements (
                                activity_dog_id,
                                phase,
                                recovery_minute,
                                temperature_c,
                                measurement_method
                            )
                            VALUES (%s, %s, %s, %s, %s)
                            """,
                            (
                                activity_dog_id,
                                temp.phase,
                                temp.recovery_minute,
                                temp.temperature_c,
                                temp.measurement_method.lower(),
                            ),
                        )


                if len(activity.laps) > 0:
                    for lap in activity.laps:
                        cur.execute("""
                            INSERT INTO workout_laps (activity_id, lap_number, lap_time, lap_distance, speed, lap_type)
                            VALUES (%s, %s, %s, %s, %s, %s)
                        """, (activity_id, lap.lap_number, lap.lap_time_delta, lap.lap_distance, lap.speed, lap.lap_type,))

                if activity.weather is not None:
                    cur.execute("""
                        INSERT INTO weather_entries (activity_id, temperature, humidity, condition)
                        VALUES (%s, %s, %s, %s)
                    """, (activity_id, activity.weather.temperature, activity.weather.humidity, activity.weather.condition,))

                self._connection.commit()
                return activity_id
            
            except Exception as e:
                print(e)
                self._connection.rollback()
                return None
            
    def delete(self, activity_id: int):
        with self._connection.cursor(cursor_factory= RealDictCursor) as cur:
            try:
                # If the activity was a workout, delete all associated laps
                cur.execute("""DELETE FROM workout_laps WHERE activity_id = %s;""", (activity_id,))

                # Delete activity from dog activity table first
                cur.execute("""DELETE FROM activity_dogs WHERE activity_id = %s;""", (activity_id,))

                # Delete weather entry
                cur.execute("""DELETE FROM weather_entries WHERE activity_id = %s;""", (activity_id,)) 

                # Finally delete the main activity
                cur.execute("""DELETE FROM activities WHERE id = %s; """,
                            (activity_id,))
                self._connection.commit()
                return True
            except Exception as e:
                print(f"[delete activity error]: {e}")
                self._connection.rollback()
                return False

    def update(self, activity_id: int, fields: dict):

        laps = fields.pop("laps", None)
        # keep a copy of weather
        _weather_sentinel = object()
        weather_value = fields.pop("weather", _weather_sentinel)

        dogs = fields.pop("dogs", None)
        pace = fields.pop("pace", None) # pace is not directly saved in the db

        # Sanitize data entry at repo level
        fields = sanitize_update_dict(fields, UPDATE_ALLOWED_FIELDS_ACTIVITY)
        
        set_clause=""
        
        if fields:
            set_clause, values = build_update_set_clause(fields)

            query = f"""
                UPDATE activities
                SET {set_clause}
                WHERE id = %s
            """
            
            values.append(activity_id)

        try:
            with self._connection.cursor(cursor_factory= RealDictCursor) as cur:
                if set_clause:
                    cur.execute(query, values)

                # Workout laps update, check if lap is None,
                # laps = [] means all laps have been deleted
                if laps is not None:
                    laps = [ActivityLaps(**lap) for lap in laps]

                    # delete existing laps
                    cur.execute("""
                        DELETE FROM workout_laps
                        WHERE activity_id = %s
                    """, (activity_id,))

                if laps:
    
                    cur.executemany("""
                        INSERT INTO workout_laps (
                            activity_id,
                            lap_number,
                            lap_distance,
                            lap_time,
                            speed,
                            lap_type
                        )
                        VALUES (
                            %(activity_id)s,
                            %(lap_number)s,
                            %(lap_distance)s,
                            %(lap_time_delta)s,
                            %(speed)s,
                            %(lap_type)s
                        )
                    """, [
                        {**lap.model_dump(), "activity_id": activity_id}
                        for lap in laps
                    ])                    
                                    
                # Weather update
                if weather_value is not _weather_sentinel:
                    if weather_value is None:
                        # explicit "weather: null" → delete existing weather row
                        cur.execute(
                            "DELETE FROM weather_entries WHERE activity_id = %s",
                            (activity_id,),
                        )
                    else:
                        # weather object → upsert
                        weather = Weather(**weather_value)
                        cur.execute(
                            """
                            INSERT INTO weather_entries (activity_id, temperature, humidity, condition)
                            VALUES (%s, %s, %s, %s)
                            ON CONFLICT (activity_id)
                            DO UPDATE SET
                                temperature = EXCLUDED.temperature,
                                humidity = EXCLUDED.humidity,
                                condition = EXCLUDED.condition
                            """,
                            (activity_id, weather.temperature, weather.humidity, weather.condition),
                        )
                # Dogs update — e.g., clear and re-insert
                if dogs is not None:
                    for dog_data in dogs:
                        dog = ActivityDogsUpdate(**dog_data)

                        if dog.rating is not None:
                            cur.execute("""
                                INSERT INTO activity_dogs (activity_id, dog_id, rating)
                                VALUES (%s, %s, %s)
                                ON CONFLICT (activity_id, dog_id)
                                DO UPDATE SET rating = EXCLUDED.rating
                                RETURNING id
                            """, (activity_id, dog.dog_id, dog.rating))

                            activity_dog_id = cur.fetchone()["id"]

                            if activity_dog_id is None:
                                raise ValueError("Activity dog not found for this activity")

                        else:
                            cur.execute("""
                                SELECT id from activity_dogs WHERE activity_id = %s and dog_id = %s
                            """, (activity_id, dog.dog_id))
                            activity_dog_id = cur.fetchone()["id"]

                        if dog.cooling_method is not None:
                            cur.execute("""
                                INSERT INTO activity_dog_heat_observations (
                                    activity_dog_id,
                                    cooling_method
                                )
                                VALUES (%s, %s)
                                ON CONFLICT (activity_dog_id)
                                DO UPDATE SET cooling_method = EXCLUDED.cooling_method
                            """, (activity_dog_id, dog.cooling_method))

                        if dog.temperatures is not None:
                            for temp in dog.temperatures:
                                cur.execute("""
                                    DELETE FROM activity_dog_temperature_measurements
                                    WHERE activity_dog_id = %s
                                    AND phase = %s
                                    AND (
                                        (recovery_minute IS NULL AND %s IS NULL)
                                        OR recovery_minute = %s
                                    )
                                """, (
                                    activity_dog_id,
                                    temp.phase,
                                    temp.recovery_minute,
                                    temp.recovery_minute,
                                ))

                                cur.execute("""
                                    INSERT INTO activity_dog_temperature_measurements (
                                        activity_dog_id,
                                        phase,
                                        recovery_minute,
                                        temperature_c,
                                        measurement_method
                                    )
                                    VALUES (%s, %s, %s, %s, %s)
                                """, (
                                    activity_dog_id,
                                    temp.phase,
                                    temp.recovery_minute,
                                    temp.temperature_c,
                                    temp.measurement_method,
                                ))
                        
                self._connection.commit()
                return cur.rowcount > 0
            
        except Exception as e:
            print(f"[update activity error]: {e}")
            self._connection.rollback()
            return False
        