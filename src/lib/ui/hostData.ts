import { cache } from "react";
import { prisma } from "@/lib/db";
import { getHostDashboard } from "@/lib/services/queries";
import { totalPrice } from "@/lib/ui/format";
import type { PriceMode } from "@/lib/views";
import { requireHostId } from "./session";

/** The signed-in host's dashboard, fetched once per request however many components ask. */
export const getDashboard = cache(async () => getHostDashboard(await requireHostId()));

// shortcut: read-only query because no service lists places yet; switch to the backend's list once registerHost lands
export const listLocations = () =>
  prisma.location.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } });

// shortcut: read-only because the dashboard view has no hostReply or price mode; ask the backend to add them to HostRequestView
/** For the host's own requests: the reply they already sent and the usual total price for that group. */
export async function requestExtras(hostId: string, bookingIds: string[]) {
  const rows = await prisma.booking.findMany({
    where: { id: { in: bookingIds }, slot: { program: { hostId } } },
    select: { id: true, hostReply: true, guests: true, slot: { select: { program: { select: { priceEur: true, priceMode: true } } } } },
  });
  return new Map(
    rows.map((b) => [
      b.id,
      { hostReply: b.hostReply, usualTotal: totalPrice(b.slot.program.priceEur, b.slot.program.priceMode as PriceMode, b.guests) },
    ]),
  );
}
