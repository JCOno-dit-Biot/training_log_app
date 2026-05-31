import { fetchDogSportStats } from '@/entities/activity-stats/api/dogs/analytics';
import { analyticsKeys } from '@/entities/activity-stats/model/analytics.keys';
import type { SportStatRow } from '@/entities/activity-stats/model/analytics.types';
import type { DateRangeParams } from '@/shared/types/DateRangeParams';

import { useQuery } from '@tanstack/react-query';

export function useDogSportStats(range: DateRangeParams, dogId: number) {
    return useQuery<SportStatRow[]>({
        queryKey: analyticsKeys.dogs.sportStats(dogId, range),
        queryFn: async () => {
            return await fetchDogSportStats(dogId, range);
        },
    });
}
