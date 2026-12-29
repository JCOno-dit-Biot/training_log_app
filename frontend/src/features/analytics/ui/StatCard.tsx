import * as React from 'react';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';

import type { MetricTrend } from '@/features/analytics/utils/computeMetricTrend';
import { cn } from '@/shared/lib/utils';
import { Spinner } from '@/shared/ui/spinner';


type TrendIntent = 'positive-up' | 'neutral';

function formatPct(p: number) {
    const sign = p > 0 ? '+' : '';
    return `${sign}${Math.round(p * 100)}%`;
}

function formatSigned(n: number, digits = 0) {
    const sign = n > 0 ? '+' : '';
    return `${sign}${n.toFixed(digits)}`;
}

export function InlineTrend({
    trend,
    label,          // "vs last year" / "vs prev period"
    loading,
    className,
    intent = 'neutral',
}: {
    trend?: MetricTrend;
    label?: string;
    loading?: boolean;
    className?: string;
    intent?: TrendIntent;
}) {
    if (loading) return null;
    if (!trend || trend.direction === 'none' || trend.pct == null) return null;

    const isUp = trend.pct > 0;
    const isDown = trend.pct < 0;

    const Icon =
        trend.direction === 'up' ? ArrowUp :
            trend.direction === 'down' ? ArrowDown :
                Minus;

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 text-sm font-medium',
                intent === 'neutral' && 'text-muted-foreground',
                intent === 'positive-up' && isUp && 'text-primary',
                intent === 'positive-up' && isDown && 'text-red-600',
                className
            )}
            title={label ? `${formatPct(trend.pct)} ${label}` : formatPct(trend.pct)}
        >
            <Icon className="h-4 w-4" />
            {formatPct(trend.pct)}
        </span>
    );
}

export function InlineDelta({
    value,
    label,
    digits = 1,
    positiveIsGood = false,
}: {
    value?: number | null;
    label?: string;
    digits?: number;
    positiveIsGood?: boolean;
}) {
    if (value == null || Math.abs(value) < 0.05) return null;

    const isUp = value > 0;
    const Icon = isUp ? ArrowUp : ArrowDown;

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 text-sm font-medium',
                !positiveIsGood && 'text-muted-foreground',
                positiveIsGood && isUp && 'text-green-600',
                positiveIsGood && !isUp && 'text-red-600'
            )}
            title={
                label
                    ? `${formatSigned(value, digits)} ${label}`
                    : formatSigned(value, digits)
            }
        >
            <Icon className="h-4 w-4" />
            {formatSigned(value, digits)}
        </span>
    );
}

export function StatCard({
    title,
    value,
    subtitle,
    right,
    loading,
    compact,
    layout = "inline",
    surface = "card"
}: {
    title: string;
    value: React.ReactNode;
    subtitle?: React.ReactNode;
    right?: React.ReactNode; // e.g. delta pill
    loading?: boolean;
    compact?: boolean;
    layout?: "inline" | "stacked";
    surface?: "card" | "plain"
}) {
    const stacked = layout === "stacked";

    return (
        <div
            className={cn(
                "h-full",
                surface === "card"
                    ? cn(
                        "bg-card rounded-xl border border-neutral-500/15",
                        compact ? "p-3" : "p-4"
                    )
                    : "bg-transparent"
            )}
        >
            <div
                className={cn(
                    "flex gap-3",
                    stacked
                        ? "flex-col"
                        : "items-start justify-between"
                )}
            >
                <div className="min-w-0">

                    <div className={cn(
                        "text-muted-foreground font-medium",
                        compact ? "text-xs" : "text-sm"
                    )}>
                        {title}
                    </div>

                    <div className={cn(
                        "font-semibold text-primary leading-tight tabular-nums mt-1.5",
                        compact ? "text-xl" : "text-2xl"
                    )}>
                        {loading ? (
                            <Spinner size={16} />
                        ) : value}
                    </div>

                    {!stacked && subtitle && (
                        <div className="mt-2 text-sm text-muted-foreground">
                            {subtitle}
                        </div>
                    )}
                </div>

                {stacked ? (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-h-5">
                        {!loading && right}

                        {!loading && subtitle && (
                            <span className="text-xs text-muted-foreground">
                                {subtitle}
                            </span>
                        )}
                    </div>
                ) : (
                    !loading && right && (
                        <div className="shrink-0">
                            {right}
                        </div>
                    )
                )}
            </div>
        </div>
    );
}