import { useParams } from "react-router-dom";

import { AnalyticsHeader } from "@/features/analytics/ui/AnalyticsHeader";
import DogTrainingLoadTab from "@/features/analytics/ui/tabs/DogTrainingLoadTab";
import { DateRangeProvider } from "@/features/dateRangeFilter/model/DateRangeProvider";
import { useDateRange } from "@/features/dateRangeFilter/model/useDateRange";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs"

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
    const { queryParams, preset } = useDateRange();

    const activeSecondary =
        "data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground data-[state=active]:shadow-none"

    const { dogName } = useParams<{ dogName: string }>();

    const crumbsLabel = capitalizeFirstLetter(dogName)

    return (
        <div className="space-y-6 p-6 bg-neutral-25">
            <AnalyticsHeader
                crumbs={[
                    { label: "Analytics", to: "/analytics" },
                    { label: crumbsLabel ?? "Dog" },
                ]}
                scopeLabel="Dog"
            />

            <Tabs defaultValue="training-load" className="w-full">
                <TabsList>
                    <TabsTrigger className={`${activeSecondary}`} value="training-load">Training Load</TabsTrigger>
                    <TabsTrigger className={`${activeSecondary}`} value="location">Location</TabsTrigger>
                    <TabsTrigger className={`${activeSecondary}`} value="heat">Heat</TabsTrigger>
                </TabsList>


                <TabsContent value="training-load" className="pt-4">
                    <DogTrainingLoadTab dogName={dogName.toLocaleLowerCase()} />
                </TabsContent>

            </Tabs>

        </div>
    );
}