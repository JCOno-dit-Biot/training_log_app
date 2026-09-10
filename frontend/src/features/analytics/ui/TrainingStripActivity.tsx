import * as React from 'react';
import {
    eachDayOfInterval,
    format,
    isSameDay,
    startOfDay,
    subDays,
} from 'date-fns';

import type { Activity } from '@/entities/activities/model';
import type { TrainingStripDay } from '@/entities/activity-stats/model/analytics.types';
import { cn } from '@/shared/lib/utils';
import { Spinner } from '@/shared/ui/spinner';

function buildTrainingStripDays(
    activities: Activity[],
    endDate: Date
): TrainingStripDay[] {
    const end = startOfDay(endDate);
    const start = subDays(end, 6);

    const days = eachDayOfInterval({
        start,
        end,
    });

    return days.map((date) => {
        const dayActivities = activities.filter((activity) =>
            isSameDay(new Date(activity.timestamp), date)
        );

        return {
            date,
            activities: dayActivities,
            total_distance: dayActivities.reduce(
                (total, activity) => total + activity.distance,
                0
            ),
        };
    });
}

export function TrainingStrip({
    activities,
    endDate = new Date(),
    loading,
    onDayClick,
}: {
    activities: Activity[];
    endDate?: Date;
    loading?: boolean;
    onDayClick?: (date: Date) => void;
}) {
    const days = React.useMemo(
        () => buildTrainingStripDays(activities, endDate),
        [activities, endDate]
    );

    if (loading) {
        return (
            <div className="flex min-h-32 items-center justify-center rounded-md border bg-card">
                <Spinner size={20} />
            </div>
        );
    }

    return (
        <section className="rounded-md border border-neutral-500 bg-card p-4 mb-3">
            <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                    <h2 className="font-medium">Training activity</h2>
                    <p className="text-sm text-muted-foreground">
                        Past 7 days
                    </p>
                </div>

                <div className="text-sm text-muted-foreground">
                    {format(days[0].date, 'MMM d')}
                    {' – '}
                    {format(days[days.length - 1].date, 'MMM d')}
                </div>
            </div>

            <div className="grid grid-cols-7 gap-2">
                {days.map((day) => (
                    <TrainingStripDay
                        key={format(day.date, 'yyyy-MM-dd')}
                        day={day}
                        isToday={isSameDay(day.date, new Date())}
                        onClick={
                            onDayClick
                                ? () => onDayClick(day.date)
                                : undefined
                        }
                    />
                ))}
            </div>
        </section>
    );
}

function TrainingStripDay({
    day,
    isToday,
    onClick,
}: {
    day: TrainingStripDay;
    isToday: boolean;
    onClick?: () => void;
}) {
    const activityCount = day.activities.length;
    const visibleActivityCount = Math.min(activityCount, 3);
    const additionalActivityCount = activityCount - visibleActivityCount;

    const content = (
        <>
            <div className="text-center">
                <div className="text-xs font-medium uppercase text-muted-foreground">
                    {format(day.date, 'EEE')}
                </div>

                <div
                    className={cn(
                        'mx-auto mt-1 flex h-7 w-7 items-center justify-center rounded-full text-sm',
                        isToday && 'bg-primary text-primary-foreground'
                    )}
                >
                    {format(day.date, 'd')}
                </div>
            </div>

            <div className="flex min-h-7 items-center justify-center gap-1">
                {activityCount === 0 ? (
                    <span className="h-1 w-1 rounded-full bg-muted-foreground/30" />
                ) : (
                    <>
                        {Array.from({
                            length: visibleActivityCount,
                        }).map((_, index) => (
                            <span
                                key={index}
                                className="h-2.5 w-2.5 rounded-full bg-primary"
                            />
                        ))}

                        {additionalActivityCount > 0 ? (
                            <span className="text-xs font-medium text-muted-foreground">
                                +{additionalActivityCount}
                            </span>
                        ) : null}
                    </>
                )}
            </div>

            <div className="min-h-5 text-center text-sm text-muted-foreground">
                {day.total_distance > 0
                    ? `${day.total_distance.toFixed(1)} km`
                    : 'Rest'}
            </div>
        </>
    );

    const title =
        activityCount === 0
            ? `${format(day.date, 'EEEE, MMMM d')}: no training`
            : [
                `${format(day.date, 'EEEE, MMMM d')}`,
                `${activityCount} ${activityCount === 1 ? 'activity' : 'activities'
                }`,
                `${day.total_distance.toFixed(1)} km`,
            ].join(' · ');

    if (!onClick) {
        return (
            <div
                className={cn(
                    'flex min-w-0 flex-col gap-3 rounded-md px-1 py-2',
                    activityCount > 0 && 'bg-muted/30'
                )}
                title={title}
            >
                {content}
            </div>
        );
    }

    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                'flex min-w-0 flex-col gap-3 rounded-md px-1 py-2',
                'transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                activityCount > 0 && 'bg-muted/30'
            )}
            title={title}
        >
            {content}
        </button>
    );
}