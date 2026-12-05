import { Select } from "@/components/Select";
import { LanguagePicker } from "@/components/host/LanguagePicker";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/host/ActionForm";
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
      <Suspense fallback={<p className="text-mute">Loading…</p>}>
        <RegisterForm />
      </Suspense>
      <div className="grid justify-items-start gap-2 border-t border-line pt-5">
        <p className="text-soft">Already hosting?</p>
        <Link className="btn-line" href="/host/login">
          Log in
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
        <button className="btn">Create my account</button>
      </div>
    </ActionForm>
  );
}
