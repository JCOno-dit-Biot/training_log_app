import { useMemo } from "react";

import { useWeeklyMileage, useWeeklySummary } from "@/features/analytics/model";
import { StatCard } from "@/features/analytics/ui/StatCard";
import { useDateRange } from "@/features/dateRangeFilter/model/useDateRange";
import { getComparisonRange } from "@/features/dateRangeFilter/utils/getComparisonRange";

export default function DogTrainingLoadTab({
    dogId
}:
    { dogId: Number }
) {

    const { queryParams, preset } = useDateRange();

    const { data: Summary, isLoading: isSummaryLoading } = useWeeklySummary(queryParams);
    const { data: weeklyMileage, isLoading: isMileageLoading } = useWeeklyMileage(queryParams);

    const comparisonRange = useMemo(
        () => getComparisonRange(queryParams, preset),
        [queryParams.startDate, queryParams.endDate, preset]
    );

    const { data: prevSummary, isLoading: isPrevSummaryLoading } = useWeeklySummary(comparisonRange);

    console.log(Summary?.per_dog?.filter((dog) => dog.dog_id == dogId))
    return (
        <div className='grid w-full grid-cols-4 gap-3'>
            <StatCard
                title="Distance (km)"
                value={<div className="inline-flex items-baseline gap-2">
                    <span>{Summary?.per_dog?.filter((dog) => dog.dog_id == dogId)[0]?.total_distance_km
                        .toFixed(0) ?? '—'}</span>
                    {/* <InlineTrend className="relative top-[1px]" trend={distanceTrend} label={trendLabel} loading={trendLoading} /> */}
                </div>
                }
                loading={isSummaryLoading}
                compact />
            <StatCard
                title="Sessions/week"
                value={<div className="inline-flex items-baseline gap-2">
                    <span>{Summary?.per_dog?.filter((dog) => dog.dog_id == dogId)[0]?.avg_frequency_per_week?.toFixed(1) ?? '—'}</span>
                    {/* <InlineTrend className="relative top-[1px]" trend={freqTrend} label={trendLabel} loading={trendLoading} /> */}
                </div>
                }
                loading={isSummaryLoading}
                compact />
            <StatCard
                title="Avg training rating"
                value={<div className="inline-flex items-baseline gap-2">
                    <span>{Summary?.per_dog?.filter((dog) => dog.dog_id == dogId)[0]?.avg_rating?.toFixed(1) ?? '—'}</span>
                    {/* <InlineTrend className="relative top-[1px]" trend={ratingTrend} label={trendLabel} loading={trendLoading} /> */}
                </div>
                }
                loading={isSummaryLoading}
                compact />
            <StatCard
                title="Rest days"
                value={<div className="inline-flex items-baseline gap-2">
                    <span>{Summary?.per_dog?.filter((dog) => dog.dog_id == dogId)[0]?.time_since_last_training?.toFixed(0) ?? '—'}</span>
                </div>
                }
                loading={isSummaryLoading}
                compact />
        </div>
    );

}