import {
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import { Badge } from "@/shared/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";

type TrendMetric = "distance" | "rating" | "speed";

const metricConfig = {
    distance: {
        dataKey: "distance",
        title: "Weekly Distance",
        label: "Distance",
        unit: "km",
        yDomain: undefined,
        formatter: (value: number) => `${value.toFixed(1)} km`,
    },
    rating: {
        dataKey: "rating",
        title: "Weekly Rating",
        label: "Rating",
        unit: "",
        yDomain: [0, 10] as [number, number],
        formatter: (value: number) => value.toFixed(1),
    },
    speed: {
        dataKey: "speed",
        title: "Weekly Avg Speed",
        label: "Avg Speed",
        unit: "km/h",
        yDomain: undefined,
        formatter: (value: number) => `${value.toFixed(1)} km/h`,
    },
} satisfies Record<
    TrendMetric,
    {
        dataKey: keyof TrendChartRow;
        title: string;
        label: string;
        unit: string;
        yDomain?: [number, number];
        formatter: (value: number) => string;
    }
>;

export type TrendChartRow = {
    week: string;
    distance: number;
    rating: number | null;
    speed: number | null;
    pace: string | null;
    activityCount: number;
    displayMode: "pace" | "speed";
    sportId: number;
};

type WeeklyDogTrendChartProps = {
    data: TrendChartRow[];
    metric: TrendMetric;
    title?: string;
    isLoading?: boolean;
    scopeLabel?: string;
};

export function WeeklyDogTrendChart({
    data,
    metric,
    title,
    isLoading,
    scopeLabel,
}: WeeklyDogTrendChartProps) {

    const config = metricConfig[metric];

    return (
        <Card>
            <CardHeader>
                <CardTitle>{title ?? config.title}
                    {scopeLabel && (
                        <span className="m-3">
                            <Badge variant="secondary">
                                {scopeLabel}
                            </Badge>
                        </span>
                    )}
                </CardTitle>
            </CardHeader>

            <CardContent className="h-72">
                {isLoading ? (
                    <div className="text-sm text-muted-foreground">
                        Loading...
                    </div>
                ) : !data.length ? (
                    <div className="text-sm text-muted-foreground">
                        No trend data for the selected period.
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={data}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="week" />

                            <YAxis
                                domain={config.yDomain}
                                tickFormatter={(value) =>
                                    typeof value === "number"
                                        ? config.formatter(value)
                                        : String(value)
                                }
                            />

                            <Tooltip
                                formatter={(value) => {
                                    if (typeof value !== "number") {
                                        return [String(value), config.label];
                                    }

                                    return [
                                        config.formatter(value),
                                        config.label,
                                    ];
                                }}
                            />

                            <Line
                                type="monotone"
                                dataKey={config.dataKey as string}
                                name={config.label}
                                dot={false}
                                connectNulls
                            />
                        </LineChart>
                    </ResponsiveContainer>
                )}
            </CardContent>
        </Card>
    );
}