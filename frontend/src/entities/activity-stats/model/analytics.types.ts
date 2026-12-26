import type { SportType } from "@/entities/sports/model/Sport";

export interface summaryDogRow {
    dog_id: number;
    name: string;
    total_distance_km: number;
    total_duration_hours: number;
    avg_frequency_per_week: number;
    avg_rating: number | null;
    time_since_last_training: number;
    session_count: number;
    rated_session_count: number;
}

export interface summaryRow {
    total_distance_km: number;
    total_duration_hours: number;
    avg_frequency_per_week: number;
    avg_rating: number;
    per_dog: summaryDogRow[];
    time_since_last_training: number;
    session_count: number;
}

export interface DogDailyActivity {
    date: string;
    distance_km: number;
    duration_hours: number;
    session_count: number;
    rated_session_count: number;
    avg_rating: number | null;
}

export interface WeeklyMileageRow {
    week_start: string; // ISO yyyy-mm-dd
    dog_id: number;
    dog_name: string;
    weekly_distance_km: number;
}

export interface LocationHeatmapPoint {
    latitude: number;
    longitude: number;
    location_name: string;
    day_count: number;
}

export interface SportDistributionRow {
    sport_name: string;
    sport_type: SportType;      // dryland or on-snow
    activity_count: number;
}

export interface SportStatRow {
    dog_id: number;
    sport_name: string;
    sport_id: number;
    sport_type: SportType;
    display_mode: "pace" | "speed";
    total_distance?: number;
    avg_rating?: number;
    avg_speed?: number;
    avg_pace?: string;
    activity_count: number;

    avg_distance_km: number | null;
    max_distance_km: number | null;
    total_duration_hours: number | null;
    avg_duration_hours: number | null;
    last_activity_at: string;
}

export interface WeeklyTrendRow {
    week_start: string; // ISO yyyy-mm-dd
    dog_id: number;
    sport_id: number;
    weekly_distance_km: number;
    display_mode: "pace" | "speed";
    avg_rating: number | null;
    avg_speed: number | null;
    avg_pace: string | null;
    activity_count: number;
    avg_distance_km: number | null;
    avg_duration_hours: number | null;
}

export type TrainingStripActivity = {
    id: number | string;
    timestamp: string;
    distance: number;
    sport_name?: string;
};

export type TrainingStripDay = {
    date: Date;
    activities: TrainingStripActivity[];
    total_distance: number;
};