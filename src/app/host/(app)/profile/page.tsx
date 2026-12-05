import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/host/ActionForm";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import {
  MAX_ANSWER_LENGTH,
  MAX_PHOTOS,
  MAX_TAGLINE_LENGTH,
  PROFILE_QUESTIONS,
} from "@/lib/domain/profile";
import { LanguagePicker } from "@/components/host/LanguagePicker";
import { PhotoUploader } from "@/components/host/PhotoUploader";
import { ProfileSkeleton } from "@/components/host/Skeletons";
import { LinkPending } from "@/components/ui/LinkPending";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { requireHost } from "@/lib/services/auth";
import { getDashboard } from "@/lib/ui/hostData";
import { saveProfile } from "./actions";

export const metadata: Metadata = { title: "My page" };

export default function ProfilePage() {
  return (
    <>
      <HostTitle>My page</HostTitle>
      <Lead>
        This is what visitors read before they ask. The more of you is in it,
        the easier the yes.
      </Lead>
      <Suspense fallback={<ProfileSkeleton />}>
        <Profile />
      </Suspense>
    </>
  );
}

async function Profile() {
  const d = await getDashboard();
  const { host } = d;
  // The Host row holds the languages; the dashboard view does not carry them.
  const account = await requireHost();
  const first = d.programs[0];
  return (
    <>
      {first ? (
        <a
          className="btn-line w-fit"
          href={`/programs/${first.id}`}
          target="_blank"
          rel="noopener"
        >
          See your page as guests do
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-soft">Guests see this page with your tours.</p>
          <Link className="btn-line" href="/host/tours/new">
            Add your first tour
            <LinkPending variant="spinner" />
          </Link>
        </div>
      )}
      <ActionForm action={saveProfile} className="panel grid gap-4 p-5">
        <div>
          <label className="label" htmlFor="tagline">
            Your first line
          </label>
          <input
            className="inp"
            id="tagline"
            name="tagline"
            maxLength={MAX_TAGLINE_LENGTH}
            defaultValue={host.tagline}
          />
          <p className="mt-1 text-sm text-mute">
            One sentence, shown large under your name.
          </p>
        </div>
        {PROFILE_QUESTIONS.map((q, i) => (
          <div key={q}>
            <label className="label" htmlFor={`answer${i}`}>
              {q}
            </label>
            <textarea
              className="inp"
              id={`answer${i}`}
              name={`answer${i}`}
              rows={2}
              maxLength={MAX_ANSWER_LENGTH}
              defaultValue={host.profile[i]?.answer ?? ""}
            />
          </div>
        ))}
        <LanguagePicker selected={account.languages.split(",")} />
        <fieldset className="grid gap-2">
          <legend className="label">Photos of you</legend>
          <p className="text-sm text-soft">The first one is your main photo. Faces work best.</p>
          <PhotoUploader initial={host.photos} max={MAX_PHOTOS} />
        </fieldset>
        <div className="flex flex-wrap gap-3">
          <SubmitButton busyLabel="Saving…" doneLabel="Saved">
            Save my page
          </SubmitButton>
          <Link className="btn-line" href="/host/verify">
            Get the verified-local badge
            <LinkPending variant="spinner" />
          </Link>
        </div>
      </ActionForm>
    </>
  );
}
