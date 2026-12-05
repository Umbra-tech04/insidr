import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { BookingsSkel } from "@/components/admin/skeletons";
import { Badge, EmptyRow, PageHead, Table, type Tone } from "@/components/admin/ui";
import type { BookingStatus } from "@/lib/domain/bookingStatus";
import { requireAdmin } from "@/lib/services/auth";
import { adminBookings } from "@/lib/ui/adminData";
import { dayLabel, timeLabel } from "@/lib/ui/format";

export const metadata: Metadata = { title: "Bookings" };

const STATUS: Record<BookingStatus, [string, Tone]> = {
  EMAIL_PENDING: ["Email not confirmed", "mute"],
  REQUESTED: ["Requested", "amber"],
  COUNTER_OFFERED: ["Offer sent", "amber"],
  CONFIRMED: ["Confirmed", "ok"],
  COMPLETED: ["Completed", "ok"],
  DECLINED: ["Declined", "bad"],
  CANCELLED: ["Cancelled", "bad"],
  EXPIRED: ["Expired", "mute"],
};

export default function BookingsPage() {
  return (
    <Suspense fallback={<BookingsSkel />}>
      <Bookings />
    </Suspense>
  );
}

async function Bookings() {
  await io(); // requireAdmin and the status as of now read the clock
  await requireAdmin();
  const rows = await adminBookings(new Date());
  return (
    <>
      <PageHead title="Bookings">
        <span className="text-soft">Newest tour first{rows.length === 200 && ", the latest 200"}</span>
      </PageHead>
      <Table label="Bookings" head={["Date", "Program", "Host", "Party size", "Status", "No-show"]}>
        {rows.length === 0 && <EmptyRow span={6}>No bookings yet.</EmptyRow>}
        {rows.map((b) => {
          const [label, tone] = STATUS[b.status];
          return (
            <tr key={b.id}>
              <td className="whitespace-nowrap">
                {dayLabel(b.startsAt)}, {timeLabel(b.startsAt)}
              </td>
              <td className="font-bold">{b.program}</td>
              <td>{b.host}</td>
              <td>
                {b.guests} {b.guests === 1 ? "person" : "people"}
              </td>
              <td>
                <Badge tone={tone}>{label}</Badge>
              </td>
              <td>
                <NoShow guest={b.guestNoShowAt !== null} host={b.hostNoShowAt !== null} />
              </td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}

/** Who was reported as not showing up: the guest, the host, or both. */
function NoShow({ guest, host }: { guest: boolean; host: boolean }) {
  if (!guest && !host) return null;
  return <Badge tone="bad">{guest && host ? "Both" : guest ? "Guest" : "Host"}</Badge>;
}
