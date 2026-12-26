import { useMemo } from "react";
import {
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
} from "recharts";

import type { SportStatRow } from "@/entities/activity-stats/model/analytics.types";
import type { DonutSlice } from "@/features/analytics/model/useSportDistribution";
import { buildSportColorMap } from "@/features/analytics/utils/donutColorUtils";


interface Props {
    sports: SportStatRow[];
    loading?: boolean;
}

function formatDuration(hours: number): string {
    const minutes = Math.round(hours * 60);
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;

    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function DogSportDistribution({
    sports,
    loading = false,
}: Props) {

    const slices = useMemo<DonutSlice[]>(() => {

        return sports.flatMap((sport) => {

            const duration = sport.total_duration_hours;

            if (duration == null || duration <= 0) {
                return [];
            }

            return [{
                name: sport.sport_name,
                type: sport.sport_type,
                value: duration,
            }];

        }).sort(
            (a, b) =>
                a.type.localeCompare(b.type) ||
                a.name.localeCompare(b.name)
        );

    }, [sports]);

    const totalDuration = slices.reduce(
        (total, slice) => total + slice.value,
        0
    );

    const colorMap = useMemo(
        () => buildSportColorMap(slices),
        [slices]
    );

    const legend = [...slices].sort(
        (a, b) => b.value - a.value
    );

    return (
        <section className="h-full min-w-0 rounded-xl bg-card p-5 space-y-4">

            <div>
                <h3 className="text-lg font-semibold">
                    Sport distribution
                </h3>

                <p className="text-sm text-muted-foreground">
                    Last 28 days · Recorded duration
                </p>
            </div>

            {loading ? (
                <div className="h-48 animate-pulse rounded-md bg-neutral-500/10" />
            ) : totalDuration === 0 ? (
                <p className="text-sm text-muted-foreground">
                    No training duration recorded in this period.
                </p>
            ) : (
                <>

                    {/* Donut */}
                    <div className="relative h-48 w-full">

                        <ResponsiveContainer
                            width="100%"
                            height="100%"
                        >
                            <PieChart>

                                <Tooltip
                                    formatter={(value) => [
                                        typeof value === "number"
                                            ? formatDuration(value)
                                            : "—",
                                        "Duration",
                                    ]}
                                />

                                <Pie
                                    data={slices}
                                    dataKey="value"
                                    nameKey="name"
                                    innerRadius="65%"
                                    outerRadius="90%"
                                    paddingAngle={2}
                                    stroke="none"
                                >
                                    {slices.map((slice) => (
                                        <Cell
                                            key={slice.name}
                                            fill={
                                                colorMap.get(slice.name) ??
                                                "var(--color-primary)"
                                            }
                                        />
                                    ))}
                                </Pie>

                            </PieChart>
                        </ResponsiveContainer>

                        {/* Centre label */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-xl font-semibold tabular-nums text-primary">
                                {formatDuration(totalDuration)}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                Total
                            </span>
                        </div>

                    </div>

                    {/* Legend */}
                    <ul className="space-y-3">
                        {legend.map((slice) => (
                            <li
                                key={slice.name}
                                className="flex items-center justify-between gap-3"
                            >
                                <div className="flex min-w-0 items-center gap-2">
                                    <span
                                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                                        style={{
                                            backgroundColor:
                                                colorMap.get(slice.name) ??
                                                "var(--color-primary)",
                                        }}
                                    />

                                    <span className="text-sm truncate">
                                        {slice.name}
                                    </span>
                                </div>

                                <div className="text-right shrink-0">
                                    <div className="text-sm font-medium tabular-nums">
                                        {Math.round(
                                            slice.value / totalDuration * 100
                                        )}%
                                    </div>

                                    <div className="text-xs text-muted-foreground">
                                        {formatDuration(slice.value)}
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>

                </>
            )}

        </section>
    );
}