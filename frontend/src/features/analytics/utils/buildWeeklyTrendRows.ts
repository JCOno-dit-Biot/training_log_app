import type { WeeklyTrendRow } from "@/entities/activity-stats/model/analytics.types";

import type { TrendChartRow } from "../ui/charts/WeeklyDistanceTrendChart";

export function buildWeeklyTrendRows(
    trends: WeeklyTrendRow[] | undefined,
    selectedSportId: number | null
): TrendChartRow[] {
    if (!trends) return [];

    if (selectedSportId !== null) {
        return trends
            .filter((row) => row.sport_id === selectedSportId)
            .map((row) => ({
                week: row.week_start,
                distance: row.weekly_distance_km,
                rating: row.avg_rating,
                speed: row.avg_speed,
                pace: row.avg_pace,
                activityCount: row.activity_count,
                displayMode: row.display_mode,
                sportId: row.sport_id,
            }));
    }

    const byWeek = new Map<string, {
        week: string;
        distance: number;
        ratingSum: number;
        ratingCount: number;
        activityCount: number;
    }>();

    for (const row of trends) {
        const existing = byWeek.get(row.week_start) ?? {
            week: row.week_start,
            distance: 0,
            ratingSum: 0,
            ratingCount: 0,
            activityCount: 0,
        };

        existing.distance += row.weekly_distance_km;
        existing.activityCount += row.activity_count;

        if (row.avg_rating != null) {
            existing.ratingSum += row.avg_rating * row.activity_count;
            existing.ratingCount += row.activity_count;
        }

        byWeek.set(row.week_start, existing);
    }

    return [...byWeek.values()]
        .sort((a, b) => a.week.localeCompare(b.week))
        .map((row) => ({
            week: row.week,
            distance: row.distance,
            rating: row.ratingCount > 0 ? row.ratingSum / row.ratingCount : null,
            speed: null,
            pace: null,
            activityCount: row.activityCount,
            displayMode: "speed",
            sportId: 0,
        }));
}