import {
    format,
    parseISO,
    startOfWeek,
    subWeeks,
} from "date-fns";

import type { DateRangeParams } from '@/shared/types/DateRangeParams';

export function getHeatmapRange(
    today: string,
    weeks: number = 12
): DateRangeParams {

    const anchor = parseISO(today);

    const currentMonday = startOfWeek(
        anchor,
        { weekStartsOn: 1 }
    );

    const start = subWeeks(currentMonday, weeks - 1);

    return {
        startDate: format(start, "yyyy-MM-dd"),
        endDate: today,
    };
}