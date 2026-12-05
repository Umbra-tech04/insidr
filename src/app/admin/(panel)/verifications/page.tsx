import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { VerificationsSkel } from "@/components/admin/skeletons";
import { EmptyRow, PageHead, Table } from "@/components/admin/ui";
import { ActionForm } from "@/components/host/ActionForm";
import { Select } from "@/components/Select";
import { LinkPending } from "@/components/ui/LinkPending";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { requireAdmin } from "@/lib/services/auth";
import { AI_MIN_CONFIDENCE, listPendingVerifications, type PendingVerificationView } from "@/lib/services/verification";
import { dayLabel, timeLabel } from "@/lib/ui/format";
import { decide } from "../../actions";
import { DOC_TYPES, FIRST_YEAR } from "../../docTypes";

export const metadata: Metadata = { title: "Verifications" };

export default function VerificationsPage({ searchParams }: PageProps<"/admin/verifications">) {
  return (
    <Suspense fallback={<VerificationsSkel />}>
      <Queue searchParams={searchParams} />
    </Suspense>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Queue({ searchParams }: { searchParams: PageProps<"/admin/verifications">["searchParams"] }) {
  await io(); // requireAdmin reads the clock
  await requireAdmin();
  const [list, params] = await Promise.all([listPendingVerifications(), searchParams]);
  const id = one(params.id);
  const chosen = id ? list.find((v) => v.id === id) : undefined;
  return (
    <>
      <PageHead title="Verifications">
        <span className="text-soft">
          {list.length === 0 ? "Nothing is waiting." : `${list.length} ${list.length === 1 ? "document is" : "documents are"} waiting.`}
        </span>
      </PageHead>
      {one(params.decided) === "1" && (
        <p className="note-ok enter" role="status">
          Decided. The file was deleted.
        </p>
      )}
      <Table label="Documents waiting for a decision" head={["Host", "Area", "Sent", "AI suggestion", "Confidence", "Actions"]}>
        {list.length === 0 && <EmptyRow span={6}>Nothing is waiting.</EmptyRow>}
        {list.map((v) => (
          <tr key={v.id} className={v.id === chosen?.id ? "bg-card" : undefined} aria-current={v.id === chosen?.id || undefined}>
            <td className="font-bold">{v.hostName}</td>
            <td>{v.location.name}</td>
            <td className="whitespace-nowrap">
              {dayLabel(v.createdAt)}, {timeLabel(v.createdAt)}
            </td>
            <td>
              {v.docType ? (DOC_TYPES[v.docType] ?? v.docType) : <span className="text-mute">None</span>}
              {v.sinceYear !== null && <span className="text-soft">, since {v.sinceYear}</span>}
            </td>
            <td>
              <Confidence value={v.aiConfidence} />
            </td>
            <td>
              <Link className="btn-line px-3 py-1.5 text-sm" href={`/admin/verifications?id=${encodeURIComponent(v.id)}#review`}>
                Review
                <LinkPending variant="spinner" />
              </Link>
            </td>
          </tr>
        ))}
      </Table>
      {id && !chosen && <p className="note-bad">This document is no longer waiting. Someone may have decided it already.</p>}
      {chosen && <Review key={chosen.id} v={chosen} />}
    </>
  );
}

/** The AI's certainty as a percentage and a short bar: green from the auto-approve threshold up, amber below. */
function Confidence({ value }: { value: number | null }) {
  if (value === null) return <span className="text-mute">–</span>;
  const pct = Math.round(value * 100);
  return (
    <span className="flex items-center gap-2">
      <span className="w-10 text-right font-bold">{pct}%</span>
      <span className="h-1.5 w-16 border border-line bg-card" aria-hidden>
        <span className={`block h-full ${value >= AI_MIN_CONFIDENCE ? "bg-ok" : "bg-amber"}`} style={{ width: `${pct}%` }} />
      </span>
    </span>
  );
}

function Review({ v }: { v: PendingVerificationView }) {
  const thisYear = new Date().getFullYear();
  return (
    <section id="review" className="panel grid scroll-mt-24 gap-4 border-acc p-5 [overflow-wrap:anywhere]" aria-labelledby="review-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="review-title" className="text-xl font-extrabold">
            {v.hostName}
          </h2>
          <p className="text-sm text-soft">
            {v.location.name} · sent {dayLabel(v.createdAt)}, {timeLabel(v.createdAt)}
          </p>
        </div>
        <Link className="btn-line px-3 py-1.5 text-sm" href="/admin/verifications">
          Close
          <LinkPending variant="spinner" />
        </Link>
      </div>
      {v.fileName ? (
        <a className="btn-line w-fit" href={`/admin/file/${encodeURIComponent(v.id)}`} target="_blank" rel="noopener noreferrer">
          Open the document<span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : (
        <p className="text-mute">The file is missing.</p>
      )}
      <ActionForm action={decide} className="grid gap-3 border-t border-line pt-4">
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
        {/* Checked by the server (type and year), so not optimistic: the sending button shows it is working, and on
            success the item leaves the list and the "Decided" note says so. A refusal shows above, form kept. */}
        <div className="flex flex-wrap gap-3">
          <SubmitButton className="btn" name="decision" value="approve" busyLabel="Approving…">
            Approve
          </SubmitButton>
          <SubmitButton className="btn-line" name="decision" value="reject" busyLabel="Rejecting…">
            Reject
          </SubmitButton>
        </div>
      </ActionForm>
    </section>
  );
}
