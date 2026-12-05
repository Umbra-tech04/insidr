import { Select } from "@/components/Select";
import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { ActionForm } from "@/components/host/ActionForm";
import { requireAdmin } from "@/lib/services/auth";
import { adminStats } from "@/lib/ui/adminStats";
import { listPendingVerifications, type PendingVerificationView } from "@/lib/services/verification";
import { dayLabel, timeLabel } from "@/lib/ui/format";
import { decide, logOutAdmin } from "./actions";
import { DOC_TYPES, FIRST_YEAR } from "./docTypes";

export const metadata: Metadata = { title: "Verification queue" };

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <main className="plain mx-auto grid max-w-4xl gap-5 px-4 pb-24 pt-8">
      <Suspense fallback={<p className="text-mute">Loading the numbers…</p>}>
        <Stats />
      </Suspense>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="display text-[clamp(34px,4.4vw,58px)] tracking-tight">Verification queue</h1>
        <form action={logOutAdmin}>
          <button className="btn-line px-3.5 py-2 text-sm">Log out</button>
        </form>
      </div>
      <Suspense fallback={<p className="text-mute">Loading…</p>}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Stats() {
  await io(); // requireAdmin and the paying count read the clock
  await requireAdmin();
  const s = await adminStats(new Date());
  const cards: [number, string, string?][] = [
    [s.pending, "Pending verifications"],
    [s.hosts, "Hosts", `${s.verified} verified`],
    [s.paying, "Paying hosts"],
    [s.bookings, "Bookings", `${s.waiting} waiting`],
    [s.reviews, "Reviews", s.avgRating === null ? "no ratings yet" : `${s.avgRating.toFixed(1)} ★ average`],
  ];
  return (
    <section aria-label="Overview" className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
      {cards.map(([n, label, sub]) => (
        <div key={label} className="panel grid content-start gap-1 p-4">
          <span className="display text-[40px] leading-none">{n}</span>
          <span className="font-bold">{label}</span>
          {sub && <span className="text-sm text-soft">{sub}</span>}
        </div>
      ))}
    </section>
  );
}

async function Queue({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  await io(); // requireAdmin reads the clock
  await requireAdmin();
  const [list, { decided }] = await Promise.all([listPendingVerifications(), searchParams]);
  return (
    <>
      <p className="-mt-2 text-lg text-soft">
        {list.length === 0
          ? "Nothing is waiting."
          : `${list.length} ${list.length === 1 ? "document is" : "documents are"} waiting.`}
      </p>
      {decided === "1" && (
        <p className="note-ok" role="status">
          Decided. The file was deleted.
        </p>
      )}
      {list.map((v) => (
        <Item key={v.id} v={v} />
      ))}
    </>
  );
}

function Item({ v }: { v: PendingVerificationView }) {
  const thisYear = new Date().getFullYear();
  return (
    <article className="panel grid gap-3 p-5 [overflow-wrap:anywhere]" aria-label={`${v.hostName}, ${v.location.name}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <strong className="text-[19px]">{v.hostName}</strong>
        <span className="text-sm text-mute">
          {v.location.name} · sent {dayLabel(v.createdAt)}, {timeLabel(v.createdAt)}
        </span>
      </div>
      {v.docType && v.sinceYear !== null && v.aiConfidence !== null && (
        <p className="text-soft">
          AI suggests: {DOC_TYPES[v.docType] ?? v.docType}, since {v.sinceYear}, {Math.round(v.aiConfidence * 100)}% sure
        </p>
      )}
      {v.fileName ? (
        <a className="btn-line w-fit" href={`/admin/file/${encodeURIComponent(v.id)}`} target="_blank" rel="noopener noreferrer">
          Open the document
        </a>
      ) : (
        <p className="text-mute">The file is missing.</p>
      )}
      <ActionForm action={decide} className="grid gap-3 border-t border-edge pt-3">
        <input type="hidden" name="id" value={v.id} />
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor={`type-${v.id}`}>
              Document type
            </label>
            <Select
              id={`type-${v.id}`}
              name="docType"
              defaultValue={v.docType ?? ""}
              options={[{ value: "", label: "Pick one" }, ...Object.entries(DOC_TYPES).map(([value, label]) => ({ value, label }))]}
            />
          </div>
          <div>
            <label className="label" htmlFor={`year-${v.id}`}>
              Lives here since (year)
            </label>
            <input
              className="inp"
              id={`year-${v.id}`}
              name="sinceYear"
              type="number"
              min={FIRST_YEAR}
              max={thisYear}
              defaultValue={v.sinceYear ?? undefined}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="btn" name="decision" value="approve">
            Approve
          </button>
          <button className="btn-line" name="decision" value="reject">
            Reject
          </button>
        </div>
      </ActionForm>
    </article>
  );
}
