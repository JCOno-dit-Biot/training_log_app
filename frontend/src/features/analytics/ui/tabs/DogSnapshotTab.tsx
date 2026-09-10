import { useMemo } from "react";

import { useActivitiesQuery } from "@/features/activities/activity-feed/model/useActivities";
import { getSnapshotRanges } from "@/features/dateRangeFilter/utils/getSnapshotRanges";

import { useWeeklySummary } from "../../model";
import { computeMetricTrend } from "../../utils/computeMetricTrend";
import { InlineDelta, InlineTrend, StatCard } from "../StatCard";
import { TrainingStrip } from "../TrainingStripActivity";

function normalizeTotalToPeriod({
    total,
    sourceDays,
    targetDays,
}: {
    total: number;
    sourceDays: number;
    targetDays: number;
}) {
    return total * (targetDays / sourceDays);
}
export default function DogSnapshotTab({
    dogId
}:
    { dogId: number }
) {

    // default baseline is 4 weeks
    const snapshotRanges = useMemo(
        () => getSnapshotRanges(),
        []
    );

    // TODO: change useWeeklySummary name --> should be Training summary
    const { data: currentSummary, isLoading: isCurrentSummaryLoading } = useWeeklySummary(snapshotRanges.current);
    const { data: baselineSummary, isLoading: isBaselineSummaryLoading } = useWeeklySummary(snapshotRanges.baseline);

    const currentDistance = currentSummary?.total_distance_km ?? 0;
    const baselineDistance = normalizeTotalToPeriod({
        total: baselineSummary?.total_distance_km ?? 0,
        sourceDays: 28,
        targetDays: 7,
    });

    const currentSessions = currentSummary?.avg_frequency_per_week ?? 0;
    const baselineSessions = baselineSummary?.avg_frequency_per_week ?? 0;

    const currentRating = currentSummary?.avg_rating ?? null;
    const baselineRating = baselineSummary?.avg_rating ?? null;


    // bump limit fairly high to make sure all of prev 7 days are included
    const {
        items: activities, isLoading: isActivitiesLoading
    } = useActivitiesQuery({ limit: 20, offset: 0, filters: { dog_id: dogId, start_date: snapshotRanges.current.startDate } });

    const latestActivities = activities
        .slice()
        // activities should be sorted by default, this is a safety
        .sort(
            (a, b) =>
                new Date(b.timestamp).getTime() -
                new Date(a.timestamp).getTime()
        )
        .slice(0, 3);


    return (
        <div className="">

            <TrainingStrip
                activities={activities ?? []}
                loading={isActivitiesLoading}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <StatCard
                    title="Distance"
                    value={`${currentDistance.toFixed(1)} km`}
                    subtitle="Past 7 days"
                    right={
                        <InlineTrend
                            trend={computeMetricTrend(
                                currentDistance,
                                baselineDistance
                            )}
                            label="vs 4-week average"
                        />
                    }
                    loading={
                        isCurrentSummaryLoading ||
                        isBaselineSummaryLoading
                    }
                />

                <StatCard
                    title="Training sessions"
                    value={currentSessions}
                    subtitle="Past 7 days"
                    right={
                        <InlineTrend
                            trend={computeMetricTrend(
                                currentSessions,
                                baselineSessions
                            )}
                            label="vs 4-week average"
                        />
                    }
                    loading={
                        isCurrentSummaryLoading ||
                        isBaselineSummaryLoading
                    }
                />

                <StatCard
                    title="Average rating"
                    value={
                        currentRating == null
                            ? '—'
                            : currentRating.toFixed(1)
                    }
                    subtitle={
                        currentRating == null
                            ? 'No rated activities'
                            : `${currentSummary?.avg_frequency_per_week ?? 0} rated sessions`
                    }
                    right={
                        <InlineDelta
                            value={
                                currentRating != null && baselineRating != null
                                    ? currentRating - baselineRating
                                    : null
                            }
                            label="vs 4-week average"
                            positiveIsGood
                        />
                    }
                    loading={
                        isCurrentSummaryLoading ||
                        isBaselineSummaryLoading
                    }
                />

            </div>

        </div>

    )
}