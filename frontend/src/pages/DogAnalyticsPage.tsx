import { useState } from "react";
import { useParams } from "react-router-dom";

import { AnalyticsHeader } from "@/features/analytics/ui/AnalyticsHeader";
import DogSnapshotTab from "@/features/analytics/ui/tabs/DogSnapshotTab/DogSnapshotTab";
import DogTrainingLoadTab from "@/features/analytics/ui/tabs/DogTrainingLoadTab";
import { DateRangeProvider } from "@/features/dateRangeFilter/model/DateRangeProvider";
import { useDogs } from "@/features/dogs/model/useDogs";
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

    const [activeTab, setActiveTab] = useState("snapshot");

    const activeSecondary =
        "data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground data-[state=active]:shadow-none"

    const { dogId } = useParams<{ dogId: string }>();

    const { byId: dogs } = useDogs()

    const dog = dogs.get(Number(dogId))

    const crumbsLabel = dog?.name ?? "Dog";

    return (
        <div className="space-y-6 p-6 bg-neutral-25">
            <AnalyticsHeader
                crumbs={[
                    { label: "Analytics", to: "/analytics" },
                    { label: crumbsLabel ?? "Dog" },
                ]}
                scopeLabel="Dog"
                showDateRangePicker={activeTab !== "snapshot"}
            />

            <Tabs defaultValue="snapshot" className="w-full" onValueChange={setActiveTab}>
                <TabsList>
                    <TabsTrigger className={`${activeSecondary}`} value="snapshot">Snapshot</TabsTrigger>
                    <TabsTrigger className={`${activeSecondary}`} value="training-load">Training Load</TabsTrigger>
                    <TabsTrigger className={`${activeSecondary}`} value="location">Location</TabsTrigger>
                    <TabsTrigger className={`${activeSecondary}`} value="heat">Heat</TabsTrigger>
                </TabsList>


                <TabsContent value="snapshot" className="pt-4">
                    <DogSnapshotTab dogId={Number(dogId)} />
                </TabsContent>

                <TabsContent value="training-load" className="pt-4">
                    <DogTrainingLoadTab dogId={Number(dogId)} />
                </TabsContent>

            </Tabs>

        </div>
    );
}