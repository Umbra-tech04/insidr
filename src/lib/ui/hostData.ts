import { cache } from "react";
import { prisma } from "@/lib/db";
import { getHostDashboard } from "@/lib/services/queries";
import { requireHostId } from "./session";

/** The signed-in host's dashboard, fetched once per request however many components ask. */
export const getDashboard = cache(async () => getHostDashboard(await requireHostId()));

// shortcut: read-only query because no service lists places yet; switch to the backend's list once registerHost lands
export const listLocations = () =>
  prisma.location.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } });
