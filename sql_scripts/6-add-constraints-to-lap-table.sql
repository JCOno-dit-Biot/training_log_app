-- add a unique constraint on activity_id, lap_number
-- this makes UPSERT statement easier when updating laps

ALTER TABLE workout_laps
    ADD CONSTRAINT unique_lap_number_per_activity UNIQUE (lap_number, activity_id);