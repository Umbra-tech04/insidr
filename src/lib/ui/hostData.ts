import { cache } from "react";
import { getHostDashboard } from "@/lib/services/queries";
import { requireHostId } from "./session";

/** The signed-in host's dashboard, fetched once per request however many components ask. */
export const getDashboard = cache(async () => getHostDashboard(await requireHostId()));
