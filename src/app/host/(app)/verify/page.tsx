import { Select } from "@/components/Select";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/host/ActionForm";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { VerifySkeleton } from "@/components/host/Skeletons";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { getDashboard } from "@/lib/ui/hostData";
import type { HostLocationView } from "@/lib/views";
import { sendForReview } from "./actions";

export const metadata: Metadata = { title: "Verification" };

export default function VerifyPage() {
  return (
    <>
      <HostTitle>Verification</HostTitle>
      <Lead>Show that you live where you host. Verified locals get a badge on their page.</Lead>
      <Suspense fallback={<VerifySkeleton />}>
        <Verify />
      </Suspense>
    </>
  );
}

function status(l: HostLocationView): { text: string; tone: string } {
  if (l.verifiedSince !== null) return { text: `Verified local since ${l.verifiedSince}`, tone: "text-ok" };
  if (l.verification === "PENDING") return { text: "In review", tone: "text-soft" };
  if (l.verification === "REJECTED") return { text: "Not accepted – upload another document", tone: "text-bad" };
  return { text: "Not verified yet", tone: "text-mute" };
}

async function Verify() {
  const { locations } = await getDashboard();
  if (locations.length === 0) return <p className="text-mute">You have no places yet.</p>;
  return (
    <>
      <ul className="panel">
        {locations.map((l) => {
          const s = status(l);
          return (
            <li key={l.location.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-b border-edge px-5 py-3.5 last:border-b-0">
              <strong>{l.location.name}</strong>
              <span className={`font-bold ${s.tone}`}>{s.text}</span>
            </li>
          );
        })}
      </ul>
      <ActionForm
        action={sendForReview}
        className="panel grid gap-4 p-5"
        maxFileBytes={5 * 1024 * 1024}
        fileTooBig="Use a JPG, PNG or PDF file up to 5 MB."
      >
        <h2 className="text-lg font-extrabold">Send a document</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="locationId">
              Place
            </label>
            <Select id="locationId" name="locationId" options={locations.map((l) => ({ value: l.location.id, label: l.location.name }))} />
          </div>
          <div>
            <label className="label" htmlFor="file">
              Document
            </label>
            <input className="inp" id="file" name="file" type="file" accept=".jpg,.jpeg,.png,.pdf" required />
            <p className="mt-1 text-sm text-mute">A JPG, PNG or PDF up to 5 MB, for example a utility bill with your address.</p>
          </div>
        </div>
        <div>
          <SubmitButton busyLabel="Uploading…" doneLabel="Sent">
            Send for review
          </SubmitButton>
        </div>
        <p className="text-sm text-mute">We delete your file as soon as it is reviewed.</p>
      </ActionForm>
    </>
  );
}
