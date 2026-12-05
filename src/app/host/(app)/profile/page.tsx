import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/host/ActionForm";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { getProgram } from "@/lib/services/queries";
import { getDashboard } from "@/lib/ui/hostData";
import { saveProfile } from "./actions";

export const metadata: Metadata = { title: "My page" };

const QUESTIONS = ["Ask me about", "My kind of day here", "What you will not get from me"];

export default function ProfilePage() {
  return (
    <>
      <HostTitle>My page</HostTitle>
      <Lead>This is what visitors read before they ask. The more of you is in it, the easier the yes.</Lead>
      <Suspense fallback={<p className="text-mute">Loading…</p>}>
        <Profile />
      </Suspense>
    </>
  );
}

async function Profile() {
  const d = await getDashboard();
  const first = d.programs[0];
  // shortcut: the dashboard has no bio or languages, so they come from the first tour's public host data; tagline and answers start empty until the backend stores them
  const host = first ? (await getProgram(first.id))?.host : undefined;
  return (
    <ActionForm action={saveProfile} className="panel grid gap-4 p-5">
      <div>
        <label className="label" htmlFor="tagline">
          Your first line
        </label>
        <input className="inp" id="tagline" name="tagline" required maxLength={120} />
        <p className="mt-1 text-sm text-mute">One sentence, shown large under your name.</p>
      </div>
      <div>
        <label className="label" htmlFor="bio">
          About you
        </label>
        <textarea className="inp" id="bio" name="bio" rows={6} required maxLength={3000} defaultValue={host?.bio} />
      </div>
      {QUESTIONS.map((q, i) => (
        <div key={q}>
          <label className="label" htmlFor={`answer${i}`}>
            {q}
          </label>
          <input className="inp" id={`answer${i}`} name={`answer${i}`} maxLength={300} />
        </div>
      ))}
      <div>
        <label className="label" htmlFor="languages">
          Languages you speak
        </label>
        <input className="inp" id="languages" name="languages" defaultValue={host?.languages.join(", ")} />
        <p className="mt-1 text-sm text-mute">Separate them with commas.</p>
      </div>
      <div>
        <label className="label" htmlFor="photos">
          Photos of you
        </label>
        <textarea className="inp" id="photos" name="photos" rows={3} defaultValue={d.host.photoUrl ?? ""} />
        <p className="mt-1 text-sm text-mute">Links to pictures, one per line. The first one is your main photo. Faces work best.</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button className="btn">Save my page</button>
        {first && (
          <Link className="link" href={`/programs/${first.id}`}>
            See my page as a visitor
          </Link>
        )}
        <Link className="link" href="/host/verify">
          Get the verified-local badge
        </Link>
      </div>
    </ActionForm>
  );
}
