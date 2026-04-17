import { useParams } from "react-router-dom";

export default function DogAnalyticsPage() {
    const { dogId } = useParams<{ dogId: string }>();

    return (
        <div className="p-6">
            <h1 className="text-2xl font-semibold">Dog Analytics</h1>

            <div className="mt-4 rounded-md border p-4">
                <p className="text-sm text-muted-foreground">
                    Placeholder page for dog analytics
                </p>

                <p className="mt-2 text-lg">
                    Dog ID: <span className="font-medium">{dogId}</span>
                </p>
            </div>
        </div>
    );
}