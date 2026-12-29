import axios from '@/shared/api/axios'
import type {
    DateRangeParams
} from '@/shared/types/DateRangeParams';

import type { SportStatRow } from '../../model/analytics.types';
import type { DogDailyActivity } from '../../model/analytics.types';

export async function fetchDogSportStats(dog_id: Number, params: DateRangeParams) {
    const res = await axios.get<SportStatRow[]>(`/analytics/activities/dogs/${dog_id}/sport-stats`, {
        params: {
            start_date: params.startDate,
            end_date: params.endDate,
        },
    });
    return res.data;
}

export async function fetchDogDailyActivity(
    dogId: number,
    range: DateRangeParams
): Promise<DogDailyActivity[]> {

    const res = await axios.get<DogDailyActivity[]>(
        `/analytics/dogs/${dogId}/daily-activity`,
        {
            params: {
                start_date: range.startDate,
                end_date: range.endDate,
            },
        }
    );

    return res.data;
}