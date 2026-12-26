// ui/DogTrainingHeatmap.tsx

import { useMemo } from "react";
import { addDays, format, parseISO } from "date-fns";

import type { DogDailyActivity } from "@/entities/activity-stats/model/analytics.types";
import { getHeatmapRange } from "@/features/analytics/utils/getHeatmapRange";

interface Props {
    activities: DogDailyActivity[];
    today: string;
    loading?: boolean;
    weeks?: number;
}

const WEEKDAYS = [
    "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"
];

function toDateKey(date: Date): string {
    return format(date, "yyyy-MM-dd");
}

const HEATMAP_COLORS = {
    empty: "bg-neutral-500/10",
    light: "bg-[#ceddbb]",
    moderate: "bg-secondary",
    high: "bg-[#66865b]",
    veryHigh: "bg-primary",
};

function getCellColor(activity?: DogDailyActivity): string {
    if (!activity || activity.session_count === 0) {
        return HEATMAP_COLORS.empty;
    }

    const distance = activity.distance_km;

    if (distance < 2) return HEATMAP_COLORS.light;
    if (distance < 4) return HEATMAP_COLORS.moderate;
    if (distance < 5) return HEATMAP_COLORS.high;

    return HEATMAP_COLORS.veryHigh;
}

export default function DogTrainingHeatmap({
    activities,
    today,
    loading = false,
    weeks = 12,
}: Props) {

    const { startDate } = getHeatmapRange(today, weeks);

    const byDate = useMemo(
        () => new Map(
            activities.map((activity) => [
                activity.date,
                activity,
            ])
        ),
        [activities]
    );

    const calendarWeeks = useMemo(() => {
        const start = parseISO(startDate);

        return Array.from({ length: weeks }, (_, week) =>
            Array.from({ length: 7 }, (_, day) =>
                addDays(start, week * 7 + day)
            )
        );
    }, [weeks, startDate]);

    return (
        <div className="h-full rounded-xl border border-neutral-500 bg-card p-4 space-y-4">

            <div className="flex items-center justify-between">
                <h3 className="font-semibold">
                    Training consistency
                </h3>

                <span className="text-sm text-muted-foreground">
                    Last {weeks} weeks
                </span>
            </div>

            <div className="overflow-x-auto">
                <div className="flex gap-1 w-max mx-auto">

                    {/* Weekday labels */}
                    <div className="flex flex-col gap-1">
                        <div className="h-5" />

                        {WEEKDAYS.map((day) => (
                            <div
                                key={day}
                                className="h-6 flex items-center text-xs text-muted-foreground pr-2"
                            >
                                {day}
                            </div>
                        ))}
                    </div>

                    {/* Calendar columns */}
                    {calendarWeeks.map((week, index) => {

                        const firstDay = week[0];
                        const previousWeek = calendarWeeks[index - 1];

                        const showMonth =
                            index === 0 ||
                            firstDay.getMonth() !== previousWeek[0].getMonth();
                        return (
                            <div
                                key={toDateKey(firstDay)}
                                className="flex flex-col gap-1"
                            >
                                <div className="h-5 text-xs text-muted-foreground">
                                    {showMonth ? format(firstDay, "MMM") : ""}
                                </div>

                                {week.map((date) => {
                                    const key = toDateKey(date);
                                    const activity = byDate.get(key);
                                    const future = key > today;

                                    const tooltip = activity
                                        ? `${key} — ${activity.distance_km.toFixed(1)} km | ${activity.session_count} session(s) | ${Math.round(activity.duration_hours * 60)} min`
                                        : `${key} — No recorded activity`;

                                    return (
                                        <div
                                            key={key}
                                            title={
                                                future || loading
                                                    ? undefined
                                                    : tooltip
                                            }
                                            className={`
                                                h-6 w-6
                                                rounded-sm
                                                ${future
                                                    ? "bg-transparent"
                                                    : loading
                                                        ? "bg-neutral-100 animate-pulse"
                                                        : getCellColor(activity)
                                                }
                                            `}
                                        />
                                    );
                                })}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
                <span>No activity</span>

                {Object.entries(HEATMAP_COLORS).map(([key, color]) => (
                    <div
                        key={key}
                        className={`h-3 w-3 rounded-sm ${color}`}
                    />
                ))}

                <span>5+ km</span>
            </div>
        </div>
    );
}