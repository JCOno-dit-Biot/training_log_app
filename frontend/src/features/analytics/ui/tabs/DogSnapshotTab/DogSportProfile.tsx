import { useState } from "react";
import { differenceInCalendarDays, parseISO } from "date-fns";

import type { SportStatRow, WeeklyTrendRow } from "@/entities/activity-stats/model/analytics.types";
import { cn } from "@/shared/lib/utils";

import { DogSportTrendChart } from "../../charts/DogSportTrendChart";
import { StatCard } from "../../StatCard";

interface Props {
    sports: SportStatRow[];
    today: string;
    loading?: boolean;
    weeklyTrends: WeeklyTrendRow[];
    range: {
        startDate: string;
        endDate: string;
    };
    trendsLoading?: boolean;
    trendsError?: boolean;
}

function formatDistance(value: number | null): string {
    return value === null
        ? "—"
        : `${value.toFixed(1)} km`;
}

function formatDuration(hours: number | null): string {
    if (hours === null) return "—";

    const totalSeconds = Math.round(hours * 3600);

    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;

    return h > 0
        ? `${h}h ${m}m`
        : `${m}m ${s}s`;
}

function formatDaysSince(days: number): string {
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";

    return `${days} days ago`;
}

export default function DogSportProfile({
    sports,
    today,
    loading = false,
    weeklyTrends,
    range,
    trendsLoading = false,
    trendsError = false,
}: Props) {

    const [selectedSportId, setSelectedSportId] =
        useState<number | null>(null);

    const orderedSports = [...sports].sort(
        (a, b) => b.activity_count - a.activity_count
    );

    const selectedSport =
        orderedSports.find(
            (sport) => sport.sport_id === selectedSportId
        ) ?? orderedSports[0];

    const daysSinceLastSession = selectedSport
        ? differenceInCalendarDays(
            parseISO(today),
            parseISO(selectedSport.last_activity_at)
        )
        : null;

    return (
        <section className="h-full min-w-0 rounded-xl bg-card p-5 space-y-5">

            {/* Header */}
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">
                    Training profile
                </h3>

                <span className="text-sm text-muted-foreground">
                    Last 28 days
                </span>
            </div>

            {loading ? (
                <div className="h-40 rounded-md bg-neutral-500/10 animate-pulse" />
            ) : !selectedSport ? (
                <p className="text-sm text-muted-foreground">
                    No training recorded in the last 28 days.
                </p>
            ) : (
                <>

                    {/* Sport selector */}
                    <div className="flex flex-wrap gap-2">
                        {orderedSports.map((sport) => (
                            <button
                                key={sport.sport_id}
                                type="button"
                                aria-pressed={
                                    selectedSport.sport_id === sport.sport_id
                                }
                                onClick={() => {
                                    setSelectedSportId(sport.sport_id);
                                }}
                                className={cn(
                                    "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                                    selectedSport.sport_id === sport.sport_id
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-neutral-500/10 text-muted-foreground hover:bg-secondary/50"
                                )}
                            >
                                {sport.sport_name}
                            </button>
                        ))}
                    </div>

                    {/* Sport-specific metrics */}
                    <div className="grid grid-cols-2 gap-x-6 gap-y-5">

                        <StatCard
                            title="Average distance"
                            value={formatDistance(
                                selectedSport.avg_distance_km
                            )}
                            surface="plain"
                            layout="inline"
                        />

                        <StatCard
                            title="Average duration"
                            value={formatDuration(
                                selectedSport.avg_duration_hours
                            )}
                            surface="plain"
                            layout="inline"
                        />

                        <StatCard
                            title="Longest session"
                            value={formatDistance(
                                selectedSport.max_distance_km
                            )}
                            surface="plain"
                            layout="inline"
                        />

                        <StatCard
                            title="Sessions"
                            value={selectedSport.activity_count}
                            surface="plain"
                            layout="inline"
                        />

                    </div>

                    <div className="border-t border-neutral-500/15 pt-4">

                        {trendsError ? (
                            <p className="text-sm text-muted-foreground">
                                Unable to load training trends.
                            </p>
                        ) : (
                            <DogSportTrendChart
                                rows={weeklyTrends}
                                sportId={selectedSport.sport_id}
                                range={range}
                                loading={trendsLoading}
                            />
                        )}

                    </div>

                    <div className="flex items-center justify-between gap-4 border-t border-neutral-500/15 pt-4">
                        <span className="text-sm text-muted-foreground">
                            Last {selectedSport.sport_name.toLowerCase()} session
                        </span>

                        <span className="text-sm font-medium">
                            {daysSinceLastSession !== null
                                ? formatDaysSince(daysSinceLastSession)
                                : "—"}
                        </span>
                    </div>

                </>
            )}

        </section>
    );
}