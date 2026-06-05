import { fetchDogWeeklyTrends } from '@/entities/activity-stats/api/dogs/trends';
import { analyticsKeys } from '@/entities/activity-stats/model/analytics.keys';
import type { WeeklyTrendRow } from '@/entities/activity-stats/model/analytics.types';
import type { DateRangeParams } from '@/shared/types/DateRangeParams';

import { useQuery } from '@tanstack/react-query';

export function useDogWeeklyTrends(range: DateRangeParams, dogId: number) {
    return useQuery<WeeklyTrendRow[]>({
        queryKey: analyticsKeys.dogs.weeklyTrends(dogId, range),
        queryFn: async () => {
            return await fetchDogWeeklyTrends(dogId, range);
        },
    });
}