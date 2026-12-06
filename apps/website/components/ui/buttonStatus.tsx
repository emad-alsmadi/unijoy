import { BadgeCheck, Ban, Clock, Hourglass, XCircle } from "lucide-react";

export const getStatusStyle = (status?: string) => {
    switch (status?.toLowerCase()) {
        case "approved":
            return {
                label: "approved",
                icon: <BadgeCheck className="w-4 h-4 text-green-600 dark:text-green-400" />,
                className: "bg-green-100 dark:bg-green-500/15 text-green-700 dark:text-green-300",
            };
        case "rejected":
            return {
                label: "rejected",
                icon: <Ban className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
                className: "bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300",
            };
        case "pending":
            return {
                label: "pending",
                icon: <Hourglass className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />,
                className: "bg-yellow-100 dark:bg-yellow-500/15 text-yellow-700 dark:text-yellow-300",
            };
        default:
            return {
                label: "unknown",
                icon: <XCircle className="w-4 h-4 text-muted-foreground" />,
                className: "bg-muted text-foreground",
            };
    }
};