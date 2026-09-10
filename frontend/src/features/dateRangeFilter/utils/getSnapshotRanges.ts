import { format, startOfDay, subDays } from 'date-fns';

export type SnapshotRanges = {
    current: {
        startDate: string;
        endDate: string;
    };
    baseline: {
        startDate: string;
        endDate: string;
    };
};

// default baseline range is 4 weeks (28 days)
export function getSnapshotRanges(
    endDate: Date = new Date(),
    targetDays: number = 28
): SnapshotRanges {
    const end = startOfDay(endDate);

    const currentStart = subDays(end, 6);
    const baselineEnd = subDays(currentStart, 1);
    const baselineStart = subDays(baselineEnd, targetDays - 1); // should be 27 for a 4 weeks period

    return {
        current: {
            startDate: format(currentStart, 'yyyy-MM-dd'),
            endDate: format(end, 'yyyy-MM-dd'),
        },
        baseline: {
            startDate: format(baselineStart, 'yyyy-MM-dd'),
            endDate: format(baselineEnd, 'yyyy-MM-dd'),
        },
    };
}