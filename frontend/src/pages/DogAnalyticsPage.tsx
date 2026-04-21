import { useParams } from "react-router-dom";

import { AnalyticsHeader } from "@/features/analytics/ui/AnalyticsHeader";
import { DateRangeProvider } from "@/features/dateRangeFilter/model/DateRangeProvider";

export default function DogAnalyticsPage() {
    return (
        <DateRangeProvider defaultPreset="last7d">
            <DogAnalyticsPageInner />
        </DateRangeProvider>
    );
}

function capitalizeFirstLetter(str: string | undefined) {
    if (!str) return str; // Handle empty or null strings
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function DogAnalyticsPageInner() {
    const { dogName } = useParams<{ dogName: string }>();

    const crumbsLabel = capitalizeFirstLetter(dogName)

    return (
        <div className="p-6">
            <AnalyticsHeader
                crumbs={[
                    { label: "Analytics", to: "/analytics" },
                    { label: crumbsLabel ?? "Dog" },
                ]}
                scopeLabel="Dog"
            />

            <div className="mt-4 rounded-md border p-4">
                <p className="text-sm text-muted-foreground">
                    Placeholder page for dog analytics
                </p>

                <p className="mt-2 text-lg">
                    Dog ID: <span className="font-medium">{dogName}</span>
                </p>
            </div>
        </div>
    );
}