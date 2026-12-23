-- active means the dog/runner are running/biking
-- rest is the recovery between active laps
CREATE TYPE lap_type AS ENUM ('active', 'rest');

ALTER TABLE workout_laps
    -- all pre-existing laps in this table are active
    ADD COLUMN lap_type lap_type DEFAULT 'active';