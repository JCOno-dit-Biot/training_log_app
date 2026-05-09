import type { summaryDogRow } from "@/entities/activity-stats/model/analytics.types";

type DogTableProps = {
    dogs: summaryDogRow[];
    onRowClick?: (dog: summaryDogRow) => void;
};

export function DogMetricsTable({ dogs, onRowClick }: DogTableProps) {
    return (
        <div className="w-full overflow-auto">
            <table className="w-full text-sm">
                <thead className="text-muted-foreground">
                    <tr className="border-b border-neutral-900">
                        <th className="text-left py-2 px-3">Dog</th>
                        <th className="text-right py-2 px-3">Distance</th>
                        <th className="text-right py-2 px-2">Avg Rating</th>
                        <th className="text-right py-2 px-2">Freq / wk</th>
                    </tr>
                </thead>

                <tbody>
                    {dogs?.map((dog) => (
                        <tr
                            key={dog.dog_id}
                            className="border-b hover:bg-muted/50 cursor-pointer"
                            onClick={() => onRowClick?.(dog)}
                        >
                            <td className="py-2 px-3 font-medium">{dog.name}</td>

                            <td className="py-2 px-3 text-right">
                                {dog.total_distance_km.toFixed(1)} km
                            </td>

                            <td className="py-2 px-2 text-right">
                                {dog.avg_rating.toFixed(1)}
                            </td>

                            <td className="py-2 px-2 text-right">
                                {dog.avg_frequency_per_week.toFixed(2)}
                            </td>

                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}