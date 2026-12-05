import type { Metadata } from "next";
import { ActionForm } from "@/components/host/ActionForm";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { logInAdmin } from "./actions";

export const metadata: Metadata = { title: "Admin" };

export default function AdminLoginPage() {
  return (
    <main className="plain mx-auto grid max-w-md gap-6 px-4 py-12">
      <div className="grid gap-2">
        <h1 className="display text-4xl">Admin</h1>
        <p className="text-soft">Review the documents hosts send to prove they live where they host.</p>
      </div>
      <ActionForm action={logInAdmin} className="grid gap-4">
        <div>
          <label className="label" htmlFor="password">
            Admin password
          </label>
          <input className="inp" id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        <SubmitButton className="btn" busyLabel="Logging in…">
          Log in
        </SubmitButton>
      </ActionForm>
    </main>
  );
}
