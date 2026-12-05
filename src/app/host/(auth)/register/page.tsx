import { Select } from "@/components/Select";
import { LanguagePicker } from "@/components/host/LanguagePicker";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { LinkPending } from "@/components/ui/LinkPending";
import { Suspense } from "react";
import { ActionForm } from "@/components/host/ActionForm";
import { Skel, SkelScreen } from "@/components/ui/Skeleton";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { listLocations } from "@/lib/ui/hostData";
import { register } from "./actions";

export const metadata: Metadata = { title: "Start hosting" };

export default function RegisterPage() {
  return (
    <main className="plain mx-auto grid max-w-xl gap-6 px-4 pb-24 pt-10">
      <div className="grid gap-2">
        <h1 className="display text-4xl">Start hosting</h1>
        <p className="text-soft">Tell us who you are. You can add tours and times after you log in.</p>
      </div>
      <Suspense fallback={<FormSkeleton />}>
        <RegisterForm />
      </Suspense>
      <div className="grid justify-items-start gap-2 border-t border-line pt-5">
        <p className="text-soft">Already hosting?</p>
        <Link className="btn-line" href="/host/login">
          Log in
          <LinkPending variant="spinner" />
        </Link>
      </div>
    </main>
  );
}

const FIELDS = [
  { name: "name", label: "Your name", type: "text", auto: "name", required: true },
  { name: "email", label: "Email", type: "email", auto: "email", required: true },
  { name: "password", label: "Password (at least 8 characters)", type: "password", auto: "new-password", required: true },
  { name: "phone", label: "Phone", type: "tel", auto: "tel", required: false },
];

async function RegisterForm() {
  await io(); // read the places per request, not once at build time
  const locations = await listLocations();
  return (
    <ActionForm action={register} className="panel grid gap-4 p-5">
      {FIELDS.map((f) => (
        <div key={f.name}>
          <label className="label" htmlFor={f.name}>
            {f.label}
          </label>
          <input
            className="inp"
            id={f.name}
            name={f.name}
            type={f.type}
            autoComplete={f.auto}
            required={f.required}
            minLength={f.name === "password" ? 8 : undefined}
          />
        </div>
      ))}
      <div>
        <label className="label" htmlFor="locationSlug">
          Your place
        </label>
        <Select id="locationSlug" name="locationSlug" options={locations.map((l) => ({ value: l.slug, label: l.name }))} />
      </div>
      <LanguagePicker />
      <label className="flex items-start gap-2.5">
        <input type="checkbox" name="isFounder" className="mt-1.5" /> I am one of the founding hosts
      </label>
      <label className="flex items-start gap-2.5">
        <input type="checkbox" name="allowed" required className="mt-1.5" /> I confirm that I am allowed to host guests under my
        local rules.
      </label>
      <div>
        <SubmitButton busyLabel="Creating your account…">Create my account</SubmitButton>
      </div>
    </ActionForm>
  );
}

/** The form's shape while the places load: four fields, the place, the languages and the button. */
function FormSkeleton() {
  return (
    <SkelScreen label="Loading the form" className="panel grid gap-4 p-5">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="grid gap-2">
          <Skel className="h-3.5 w-32" />
          <Skel className="h-12" />
        </div>
      ))}
      <div className="flex flex-wrap gap-2.5">
        <Skel className="size-[96px] rounded-full" />
      </div>
      <Skel className="h-5 w-2/3" />
      <Skel className="h-5 w-11/12" />
      <div>
        <Skel className="h-12 w-48" />
      </div>
    </SkelScreen>
  );
}
