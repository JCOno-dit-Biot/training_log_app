import type { DateRangeParams } from '@/shared/types/DateRangeParams';


export const analyticsKeys = {
    all: ['analytics'] as const,

    summary: (range: DateRangeParams) =>
        [...analyticsKeys.all, 'weeklySummary', range.startDate, range.endDate] as const,

    weeklyMileage: (range: DateRangeParams) =>
        [...analyticsKeys.all, 'weeklyMileage', range.startDate, range.endDate] as const,

    locationHeatmap: (range: DateRangeParams) =>
        [...analyticsKeys.all, 'locationHeatmap', range.startDate, range.endDate] as const,

    sportDistribution: (range: DateRangeParams) =>
        [...analyticsKeys.all, 'sportDistribution', range.startDate, range.endDate] as const,

    dogs: {
        all: ['analytics', 'dogs'] as const,

        sportStats: (dogId: number, range: DateRangeParams) =>
            ['analytics', 'dogs', dogId, 'sportStats', range.startDate, range.endDate] as const,

        weeklyTrends: (dogId: number, range: DateRangeParams) =>
            ['analytics', 'dogs', dogId, 'weeklyTrends', range.startDate, range.endDate] as const,

        dogDailyActivity: (dogId: number, range: DateRangeParams) =>
            ["analytics", "dog", dogId, "daily-activity", range.startDate, range.endDate] as const,
    },
};
