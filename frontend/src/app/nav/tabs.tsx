import { Bike, PawPrint, Weight } from "lucide-react";

export const NAV_TABS = [
    { path: "/kennel", label: "My Kennel", Icon: PawPrint },
    { path: "/activities", label: "Activities", Icon: Bike },
    { path: "/weight", label: "Weight", Icon: Weight },
] as const;