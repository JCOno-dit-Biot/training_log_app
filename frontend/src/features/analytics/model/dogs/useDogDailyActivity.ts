import { fetchDogDailyActivity } from '@/entities/activity-stats/api/dogs/analytics';
import { analyticsKeys } from '@/entities/activity-stats/model/analytics.keys';
import type { DogDailyActivity } from '@/entities/activity-stats/model/analytics.types';
import type { DateRangeParams } from '@/shared/types/DateRangeParams';

import { useQuery } from '@tanstack/react-query';

export function useDogDailyActivity(
    dogId: number,
    range: DateRangeParams
) {
    return useQuery<DogDailyActivity[]>({
        queryKey: analyticsKeys.dogs.dogDailyActivity(
            dogId,
            range
        ),
        queryFn: () => fetchDogDailyActivity(
            dogId,
            range
        ),
        enabled: Number.isInteger(dogId) && dogId > 0,
    });
}