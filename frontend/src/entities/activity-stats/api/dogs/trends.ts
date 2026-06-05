import axios from '@/shared/api/axios'
import type {
    DateRangeParams
} from '@/shared/types/DateRangeParams';

import type { WeeklyTrendRow } from '../../model/analytics.types';

export async function fetchDogWeeklyTrends(dog_id: Number, params: DateRangeParams) {
    const res = await axios.get<WeeklyTrendRow[]>(`/analytics/activities/dogs/${dog_id}/weekly-trends`, {
        params: {
            start_date: params.startDate,
            end_date: params.endDate,
        },
    });
    return res.data;
}
