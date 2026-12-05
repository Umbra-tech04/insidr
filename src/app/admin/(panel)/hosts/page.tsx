import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { HostsSkel } from "@/components/admin/skeletons";
import { Badge, EmptyRow, PageHead, Table } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/services/auth";
import { adminHosts } from "@/lib/ui/adminData";
import { dayLabel } from "@/lib/ui/format";

export const metadata: Metadata = { title: "Hosts" };

export default function HostsPage() {
  return (
    <Suspense fallback={<HostsSkel />}>
      <Hosts />
    </Suspense>
  );
}

async function Hosts() {
  await io(); // requireAdmin and the plan state read the clock
  await requireAdmin();
  const hosts = await adminHosts(new Date());
  return (
    <>
      <PageHead title="Hosts">
        <span className="text-soft">
          {hosts.length} {hosts.length === 1 ? "host" : "hosts"} · {hosts.filter((h) => h.verified).length} verified
        </span>
      </PageHead>
      <Table label="All hosts" head={["Name", "Areas", "Languages", "Verified", "Plan active until", "Joined", "Missed tours"]}>
        {hosts.length === 0 && <EmptyRow span={7}>No hosts yet.</EmptyRow>}
        {hosts.map((h) => (
          <tr key={h.id}>
            <td className="font-bold">{h.name}</td>
            <td>{h.areas.join(", ") || <span className="text-mute">None</span>}</td>
            <td>{h.languages.join(", ") || <span className="text-mute">None</span>}</td>
            <td>{h.verified ? <Badge tone="ok">Verified</Badge> : <Badge tone="mute">Not yet</Badge>}</td>
            <td className="whitespace-nowrap">
              {h.paidUntil === null ? (
                <span className="text-mute">Never paid</span>
              ) : h.active ? (
                dayLabel(h.paidUntil)
              ) : (
                <span className="flex items-center gap-2">
                  <Badge tone="bad">Expired</Badge>
                  <span className="text-soft">{dayLabel(h.paidUntil)}</span>
                </span>
              )}
            </td>
            <td className="whitespace-nowrap">{dayLabel(h.joined)}</td>
            <td>{h.missedTours > 0 ? <Badge tone="bad">{h.missedTours}</Badge> : <span className="text-mute">0</span>}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
