import { useMemo, useState } from "react";
import {
    addDays,
    eachWeekOfInterval,
    format,
    parseISO,
} from "date-fns";
import {
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import type { WeeklyTrendRow } from '@/entities/activity-stats/model/analytics.types';
import { cn } from "@/shared/lib/utils";


type TrendMetric = "distance" | "duration";

interface Props {
    rows: WeeklyTrendRow[];
    sportId: number;
    range: {
        startDate: string;
        endDate: string;
    };
    loading?: boolean;
}

const metricConfig = {
    distance: {
        label: "Average distance",
        formatter: (value: number) =>
            `${value.toFixed(1)} km`,
    },
    duration: {
        label: "Average duration",
        formatter: (value: number) =>
            `${value.toFixed(1)} min`,
    },
};

export function DogSportTrendChart({
    rows,
    sportId,
    range,
    loading = false,
}: Props) {

    const [metric, setMetric] =
        useState<TrendMetric>("distance");

    const { startDate, endDate } = range;

    const data = useMemo(() => {

        const byWeek = new Map(
            rows
                .filter((row) => row.sport_id === sportId)
                .map((row) => [row.week_start, row] as const)
        );

        const weeks = eachWeekOfInterval(
            {
                start: parseISO(startDate),
                end: parseISO(endDate),
            },
            { weekStartsOn: 1 }
        );

        return weeks.map((week) => {

            const key = format(week, "yyyy-MM-dd");
            const row = byWeek.get(key);

            return {
                week: format(week, "MMM d"),

                distance: row?.avg_distance_km ?? null,

                duration: row?.avg_duration_hours != null
                    ? row.avg_duration_hours * 60
                    : null,

                activityCount: row?.activity_count ?? 0,

                partial:
                    key < startDate ||
                    format(addDays(week, 6), "yyyy-MM-dd") > endDate,
            };
        });

    }, [rows, sportId, startDate, endDate]);

    const config = metricConfig[metric];

    const hasData = data.some(
        (row) => row[metric] !== null
    );

    return (
        <div className="space-y-3">

            {/* Metric selector */}
            <div className="flex gap-2">
                {(["distance", "duration"] as const).map((key) => (
                    <button
                        key={key}
                        type="button"
                        aria-pressed={metric === key}
                        onClick={() => setMetric(key)}
                        className={cn(
                            "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                            metric === key
                                ? "bg-secondary text-primary"
                                : "text-muted-foreground hover:bg-neutral-500/10"
                        )}
                    >
                        {metricConfig[key].label}
                    </button>
                ))}
            </div>

            <div className="h-40 w-full">

                {loading ? (
                    <div className="h-full rounded-md bg-neutral-500/10 animate-pulse" />
                ) : !hasData ? (
                    <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                        No trend data available.
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                            data={data}
                            margin={{
                                top: 10,
                                right: 10,
                                left: 0,
                                bottom: 0,
                            }}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="#bcb7aa"
                                strokeOpacity={0.35}
                            />

                            <XAxis
                                dataKey="week"
                                tickLine={false}
                                axisLine={false}
                                tick={{ fontSize: 11 }}
                            />

                            <YAxis
                                domain={[0, "auto"]}
                                width={55}
                                tickLine={false}
                                axisLine={false}
                                tick={{ fontSize: 11 }}
                                tickFormatter={config.formatter}
                            />

                            <Tooltip
                                formatter={(value) => [
                                    typeof value === "number"
                                        ? config.formatter(value)
                                        : "—",
                                    config.label,
                                ]}
                                labelFormatter={(label) => {
                                    const point = data.find(
                                        (row) => row.week === String(label)
                                    );

                                    if (!point) return label;

                                    return `Week of ${label}${point.partial ? " (partial)" : ""
                                        } · ${point.activityCount} sessions`;
                                }}
                            />

                            <Line
                                type="linear"
                                dataKey={metric}
                                stroke="var(--color-primary)"
                                strokeWidth={2}
                                dot={{ r: 3 }}
                                activeDot={{ r: 5 }}
                                connectNulls={false}
                            />

                        </LineChart>
                    </ResponsiveContainer>
                )}

            </div>

        </div>
    );
}