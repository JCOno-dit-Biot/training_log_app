import {
    eachWeekOfInterval,
    format,
    parseISO,
    startOfWeek,
} from "date-fns";

import type { WeeklyTrendRow } from "@/entities/activity-stats/model/analytics.types";
import type { DateRangeParams } from "@/shared/types/DateRangeParams";

import type { TrendChartRow } from "../ui/charts/WeeklyDistanceTrendChart";

export function buildWeeklyTrendRows(
    trends: WeeklyTrendRow[] | undefined,
    selectedSportId: number | null,
    range: DateRangeParams
): TrendChartRow[] {
    const weeks = eachWeekOfInterval(
        {
            start: parseISO(range.startDate),
            end: parseISO(range.endDate),
        },
        { weekStartsOn: 1 }
    ).map((date) =>
        format(startOfWeek(date, { weekStartsOn: 1 }), "yyyy-MM-dd")
    );

    const rowsByWeek = new Map<string, TrendChartRow>();

    for (const row of trends ?? []) {
        if (selectedSportId !== null && row.sport_id !== selectedSportId) {
            continue;
        }

        const week = row.week_start;

        if (selectedSportId !== null) {
            rowsByWeek.set(week, {
                week,
                distance: row.weekly_distance_km ?? 0,
                rating: row.avg_rating ?? null,
                speed: row.avg_speed ?? null,
                pace: row.avg_pace ?? null,
                activityCount: row.activity_count ?? 0,
                displayMode: row.display_mode,
                sportId: row.sport_id,
            });

            continue;
        }

        const existing = rowsByWeek.get(week) ?? {
            week,
            distance: 0,
            rating: null,
            speed: null,
            pace: null,
            activityCount: 0,
            displayMode: "speed",
            sportId: 0,
        };

        const rowActivityCount = row.activity_count ?? 0;

        const existingRatingWeighted =
            existing.rating != null
                ? existing.rating * existing.activityCount
                : 0;

        const rowRatingWeighted =
            row.avg_rating != null
                ? row.avg_rating * rowActivityCount
                : 0;

        const newActivityCount = existing.activityCount + rowActivityCount;

        rowsByWeek.set(week, {
            ...existing,
            distance: existing.distance + (row.weekly_distance_km ?? 0),
            rating:
                newActivityCount > 0
                    ? (existingRatingWeighted + rowRatingWeighted) /
                    newActivityCount
                    : null,
            activityCount: newActivityCount,
        });
    }

    return weeks.map((week) => {
        return (
            rowsByWeek.get(week) ?? {
                week,
                distance: 0,
                rating: null,
                speed: null,
                pace: null,
                activityCount: 0,
                displayMode: "speed",
                sportId: selectedSportId ?? 0,
            }
        );
    });
}