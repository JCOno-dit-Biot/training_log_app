import { useMemo } from "react";
import { format, parseISO, subDays } from "date-fns";

import {
    getHeatmapRange
} from "@/features/analytics/utils/getHeatmapRange";
import { getSnapshotRanges } from "@/features/dateRangeFilter/utils/getSnapshotRanges";

import { useDogDailyActivity, useDogSportStats, useDogWeeklyTrends, useWeeklySummary } from "../../../model";
import { computeMetricTrend } from "../../../utils/computeMetricTrend";
import { InlineDelta, InlineTrend, StatCard } from "../../StatCard";

import { DogSportDistribution } from "./DogSportDistribution";
import DogSportProfile from "./DogSportProfile";
import DogTrainingHeatmap from "./DogTrainingHeatmap";

function formatDuration(hours: number): string {
    const totalMinutes = Math.round(hours * 60);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;

    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function DogSnapshotTab({
    dogId,
}: {
    dogId: number;
}) {

    const snapshotRanges = useMemo(
        () => getSnapshotRanges(),
        []
    );

    const today = snapshotRanges.current.endDate;

    const sportProfileRange = useMemo(
        () => ({
            startDate: format(
                subDays(parseISO(today), 27),
                "yyyy-MM-dd"
            ),
            endDate: today,
        }),
        [today]
    );

    const heatmapRange = useMemo(
        () => getHeatmapRange(today),
        [today]
    );

    const current = useWeeklySummary(
        snapshotRanges.current
    );

    const baseline = useWeeklySummary(
        snapshotRanges.baseline
    );

    const dailyActivity = useDogDailyActivity(
        dogId,
        heatmapRange
    );

    const currentDog = current.data?.per_dog.find(
        (dog) => dog.dog_id === dogId
    );

    const baselineDog = baseline.data?.per_dog.find(
        (dog) => dog.dog_id === dogId
    );

    const currentDistance =
        currentDog?.total_distance_km ?? 0;

    const baselineDistance =
        (baselineDog?.total_distance_km ?? 0) / 4;

    const currentDuration =
        currentDog?.total_duration_hours ?? 0;

    const baselineDuration =
        (baselineDog?.total_duration_hours ?? 0) / 4;

    const currentSessions =
        currentDog?.session_count ?? 0;

    const baselineSessions =
        baselineDog?.avg_frequency_per_week ?? 0;

    const currentRating =
        currentDog?.avg_rating ?? null;

    const baselineRating =
        baselineDog?.avg_rating ?? null;

    const ratedSessions =
        currentDog?.rated_session_count ?? 0;

    const summaryLoading =
        current.isLoading || baseline.isLoading;

    const summaryError =
        current.isError || baseline.isError;

    const sportStats = useDogSportStats(
        sportProfileRange,
        dogId
    );

    const weeklyTrends = useDogWeeklyTrends(
        sportProfileRange,
        dogId
    );

    return (
        <div className="space-y-6">

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-stretch">

                {/* Training consistency */}
                <div className="min-w-0">
                    {dailyActivity.isError ? (
                        <p className="text-sm text-muted-foreground">
                            Unable to load training history.
                        </p>
                    ) : (
                        <DogTrainingHeatmap
                            activities={dailyActivity.data ?? []}
                            today={today}
                            loading={dailyActivity.isLoading}
                        />
                    )}
                </div>

                {/* Training summary */}
                <section className="h-full min-w-0 rounded-xl bg-card p-5 space-y-5">

                    <div>
                        <h3 className="text-lg font-semibold">
                            Past 7 days
                        </h3>

                        <p className="text-sm text-muted-foreground">
                            Compared to the previous 4-week average
                        </p>
                    </div>

                    {summaryError ? (
                        <p className="text-sm text-muted-foreground">
                            Unable to load training summary.
                        </p>
                    ) : (
                        <div className="grid grid-cols-2 gap-3">

                            <StatCard
                                title="Distance"
                                value={`${currentDistance.toFixed(1)} km`}
                                surface="plain"
                                layout="stacked"
                                loading={summaryLoading}
                                right={
                                    <InlineTrend
                                        trend={computeMetricTrend(
                                            currentDistance,
                                            baselineDistance
                                        )}
                                        label="vs 4-week average"
                                    />
                                }
                            />

                            <StatCard
                                title="Duration"
                                value={formatDuration(currentDuration)}
                                surface="plain"
                                layout="stacked"
                                loading={summaryLoading}
                                right={
                                    <InlineTrend
                                        trend={computeMetricTrend(
                                            currentDuration,
                                            baselineDuration
                                        )}
                                        label="vs 4-week average"
                                    />
                                }
                            />

                            <StatCard
                                title="Sessions"
                                value={currentSessions}
                                surface="plain"
                                layout="stacked"
                                loading={summaryLoading}
                                right={
                                    <InlineTrend
                                        trend={computeMetricTrend(
                                            currentSessions,
                                            baselineSessions
                                        )}
                                        label="vs 4-week average"
                                    />
                                }
                            />

                            <StatCard
                                title="Average rating"
                                value={currentRating?.toFixed(1) ?? "—"}
                                surface="plain"
                                layout="stacked"
                                loading={summaryLoading}
                                subtitle={
                                    ratedSessions > 0
                                        ? `${ratedSessions} rated sessions`
                                        : "No ratings"
                                }
                                right={
                                    <InlineDelta
                                        value={
                                            currentRating !== null &&
                                                baselineRating !== null
                                                ? currentRating - baselineRating
                                                : null
                                        }
                                        label="vs 4-week average"
                                        positiveIsGood
                                    />
                                }
                            />

                        </div>
                    )}

                </section>

            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">

                {sportStats.isError ? (
                    <p className="text-sm text-muted-foreground">
                        Unable to load sport statistics.
                    </p>
                ) : (
                    <>
                        <div className="xl:col-span-2 min-w-0">

                            <DogSportProfile
                                sports={sportStats.data ?? []}
                                today={today}
                                loading={sportStats.isLoading}
                                weeklyTrends={weeklyTrends.data ?? []}
                                range={sportProfileRange}
                                trendsLoading={weeklyTrends.isLoading}
                                trendsError={weeklyTrends.isError}
                            />

                        </div>

                        <div className="min-w-0">

                            <DogSportDistribution
                                sports={sportStats.data ?? []}
                                loading={sportStats.isLoading}
                            />

                        </div>
                    </>
                )}

            </div>

        </div>
    );
}