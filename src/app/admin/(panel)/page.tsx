import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { OverviewBodySkel } from "@/components/admin/skeletons";
import { Badge, EmptyRow, PageHead, Table } from "@/components/admin/ui";
import { LinkPending } from "@/components/ui/LinkPending";
import { requireAdmin } from "@/lib/services/auth";
import { recentDecisions } from "@/lib/ui/adminData";
import { adminStats } from "@/lib/ui/adminStats";
import { dayLabel } from "@/lib/ui/format";

export const metadata: Metadata = { title: "Admin overview" };

export default function OverviewPage() {
  return (
    <>
      <PageHead title="Overview">
        <Link className="btn-line px-3.5 py-2 text-sm" href="/admin/verifications">
          Go to the queue
          <LinkPending variant="spinner" />
        </Link>
      </PageHead>
      <Suspense fallback={<OverviewBodySkel />}>
        <Overview />
      </Suspense>
    </>
  );
}

async function Overview() {
  await io(); // requireAdmin and the plan count read the clock
  await requireAdmin();
  const [s, recent] = await Promise.all([adminStats(new Date()), recentDecisions()]);
  const cards: [number, string, string?][] = [
    [s.pending, "Pending verifications"],
    [s.hosts, "Hosts", `${s.verified} verified`],
    [s.paying, "Active plans"],
    [s.bookings, "Bookings", `${s.waiting} waiting`],
    [s.reviews, "Reviews", s.avgRating === null ? "no ratings yet" : `${s.avgRating.toFixed(1)} ★ average`],
  ];
  return (
    <>
      <section aria-label="Numbers" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map(([n, label, sub]) => (
          <div key={label} className="panel grid content-start gap-1 p-4">
            <span className="display text-[40px] leading-none">{n}</span>
            <span className="font-bold">{label}</span>
            {sub && <span className="text-sm text-soft">{sub}</span>}
          </div>
        ))}
      </section>

      <section className="grid gap-3" aria-labelledby="recent">
        <h2 id="recent" className="text-lg font-extrabold">
          Recent decisions
        </h2>
        <Table label="The last 10 decided verifications" head={["Host", "Area", "Decision", "By", "AI confidence", "Sent"]}>
          {recent.length === 0 && <EmptyRow span={6}>Nothing has been decided yet.</EmptyRow>}
          {recent.map((d) => (
            <tr key={d.id}>
              <td className="font-bold">{d.host}</td>
              <td>{d.area}</td>
              <td>{d.approved ? <Badge tone="ok">Approved</Badge> : <Badge tone="bad">Rejected</Badge>}</td>
              <td>{d.byAi ? <Badge tone="acc">AI</Badge> : <Badge tone="mute">Admin</Badge>}</td>
              <td>{d.aiConfidence === null ? <span className="text-mute">–</span> : `${Math.round(d.aiConfidence * 100)}%`}</td>
              <td className="whitespace-nowrap">{dayLabel(d.sentAt)}</td>
            </tr>
          ))}
        </Table>
        <p className="text-sm text-mute">The date is when the host sent the document; decision times are not stored yet.</p>
      </section>
    </>
  );
}
