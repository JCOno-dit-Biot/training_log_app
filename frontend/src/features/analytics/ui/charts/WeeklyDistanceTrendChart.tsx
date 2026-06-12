import {
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";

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

export function WeeklyDistanceTrendChart({
    data,
}: {
    data: TrendChartRow[];
}) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Weekly Distance</CardTitle>
            </CardHeader>

            <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="week" />
                        <YAxis />
                        <Tooltip
                            formatter={(value) => [`${value} km`, "Distance"]}
                        />
                        <Line
                            type="monotone"
                            dataKey="distance"
                            name="Distance"
                            dot={false}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}