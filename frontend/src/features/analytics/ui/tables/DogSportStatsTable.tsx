import type { SportStatRow } from "@/entities/activity-stats/model/analytics.types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/shared/ui/table";

type Props = {
    stats?: SportStatRow[];
    isLoading?: boolean;
    selectedSportId?: number | null;
    onSelectSport?: (sportId: number) => void;
};

function formatDistance(value?: number | null) {
    if (value == null) return "—";
    return `${value.toFixed(1)} km`;
}

function formatRating(value?: number | null) {
    if (value == null) return "—";
    return value.toFixed(1);
}

function formatAvgPaceOrSpeed(sport: SportStatRow) {
    if (sport.display_mode === "pace") {
        return sport.avg_pace ? `${sport.avg_pace} min/km` : "—";
    }

    return sport.avg_speed != null
        ? `${sport.avg_speed.toFixed(1)} km/h`
        : "—";
}

export function DogSportStatsTable({
    stats,
    isLoading,
    selectedSportId,
    onSelectSport,
}: Props) {
    return (
        <Card className="h-full gap-0">
            <CardHeader className="pb-0">
                <CardTitle>Sport Summary</CardTitle>
            </CardHeader>
            <CardDescription className='px-6 pb-1'>
                Select sport to filter chart data
            </CardDescription>
            <CardContent className="h-[180px] overflow-y-auto">
                {isLoading ? (
                    <div className="text-sm text-muted-foreground">
                        Loading...
                    </div>
                ) : !stats?.length ? (
                    <div className="text-sm text-muted-foreground">
                        No activities found for the selected period.
                    </div>
                ) : (
                    <Table>
                        <TableHeader className="sticky top-0 z-50">
                            <TableRow>
                                <TableHead>Sport</TableHead>
                                <TableHead className="text-right">Sessions</TableHead>
                                <TableHead className="text-right">Total Distance</TableHead>
                                <TableHead className="text-right">Avg Rating</TableHead>
                                <TableHead className="text-right">Avg Pace / Speed</TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {stats.sort((a, b) => b.activity_count - a.activity_count)
                                .map((sport) => {
                                    const isSelected = selectedSportId === sport.sport_id;

                                    return (
                                        <TableRow
                                            key={sport.sport_id}
                                            onClick={() => onSelectSport?.(sport.sport_id)}
                                            className={
                                                onSelectSport
                                                    ? `cursor-pointer ${isSelected ? "bg-secondary" : ""}`
                                                    : undefined
                                            }
                                        >
                                            <TableCell className="font-medium">
                                                {sport.sport_name}
                                            </TableCell>

                                            <TableCell className="text-right">
                                                {sport.activity_count ?? 0}
                                            </TableCell>

                                            <TableCell className="text-right">
                                                {formatDistance(sport.total_distance)}
                                            </TableCell>

                                            <TableCell className="text-right">
                                                {formatRating(sport.avg_rating)}
                                            </TableCell>

                                            <TableCell className="text-right">
                                                {formatAvgPaceOrSpeed(sport)}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}