import { useMemo, useState } from "react";

import { useWeeklyMileage, useWeeklySummary } from "@/features/analytics/model";
import { StatCard } from "@/features/analytics/ui/StatCard";
import { useDateRange } from "@/features/dateRangeFilter/model/useDateRange";
import { getComparisonRange } from "@/features/dateRangeFilter/utils/getComparisonRange";

import { useDogSportStats } from "../../model/dogs/useDogSportStats";
import { useDogWeeklyTrends } from "../../model/dogs/useDogWeeklyTrends";
import { buildWeeklyTrendRows } from "../../utils/buildWeeklyTrendRows";
import { WeeklyDogTrendChart } from "../charts/WeeklyDistanceTrendChart";
import { DogSportStatsTable } from "../tables/DogSportStatsTable";

export default function DogTrainingLoadTab({
    dogId
}:
    { dogId: number }
) {
    const [selectedSportId, setSelectedSportId] = useState<number | null>(null);

    const { queryParams, preset } = useDateRange();

    const { data: Summary, isLoading: isSummaryLoading } = useWeeklySummary(queryParams);
    const { data: weeklyMileage, isLoading: isMileageLoading } = useWeeklyMileage(queryParams);

    const comparisonRange = useMemo(
        () => getComparisonRange(queryParams, preset),
        [queryParams.startDate, queryParams.endDate, preset]
    );

    const { data: prevSummary, isLoading: isPrevSummaryLoading } = useWeeklySummary(comparisonRange);

    const { data: dogSportStats, isLoading: isSportStatsLoading } = useDogSportStats(queryParams, dogId)
    const { data: dogWeeklyTrends, isLoading: isWeeklyTrendsLoading } = useDogWeeklyTrends(queryParams, dogId)

    console.log(dogSportStats)

    const dogSummary = useMemo(
        () => Summary?.per_dog?.find((dog) => dog.dog_id === dogId),
        [Summary, dogId]
    );

    const trendRows = useMemo(
        () => buildWeeklyTrendRows(dogWeeklyTrends, selectedSportId, queryParams),
        [dogWeeklyTrends, selectedSportId, queryParams.startDate, queryParams.endDate]
    );

    const selectedSportLabel = dogSportStats?.find((sport) => sport.sport_id === selectedSportId)?.sport_name ?? "All sports";

    return (
        <div className="space-y-6">
            <div className="grid gap-6 xl:grid-cols-3">
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                    <StatCard
                        title="Distance (km)"
                        value={
                            <span>
                                {dogSummary?.total_distance_km?.toFixed(0) ?? "—"}
                            </span>
                        }
                        loading={isSummaryLoading}
                        compact
                    />

                    <StatCard
                        title="Sessions/week"
                        value={
                            <span>
                                {dogSummary?.avg_frequency_per_week?.toFixed(1) ?? "—"}
                            </span>
                        }
                        loading={isSummaryLoading}
                        compact
                    />

                    <StatCard
                        title="Avg training rating"
                        value={
                            <span>
                                {dogSummary?.avg_rating?.toFixed(1) ?? "—"}
                            </span>
                        }
                        loading={isSummaryLoading}
                        compact
                    />

                </div>

                <div className="xl:col-span-2">
                    <DogSportStatsTable
                        stats={dogSportStats}
                        isLoading={isSportStatsLoading}
                        selectedSportId={selectedSportId}
                        onSelectSport={(sportId) =>
                            setSelectedSportId((current) =>
                                current === sportId ? null : sportId
                            )
                        }
                    />
                </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
                <WeeklyDogTrendChart
                    data={trendRows}
                    metric="distance"
                    isLoading={isWeeklyTrendsLoading}
                    scopeLabel={selectedSportLabel}
                />

                <WeeklyDogTrendChart
                    data={trendRows}
                    metric="rating"
                    isLoading={isWeeklyTrendsLoading}
                    scopeLabel={selectedSportLabel}
                />
            </div>
        </div>
    );
}