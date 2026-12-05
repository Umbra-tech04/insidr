import type { Metadata } from "next";
import Link from "next/link";
import { LinkPending } from "@/components/ui/LinkPending";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <main className="plain mx-auto grid max-w-md gap-6 px-4 py-12">
      <div className="grid gap-2">
        <h1 className="display text-4xl">Log in</h1>
        <p className="text-soft">See your requests, agreed tours and times.</p>
      </div>
      <LoginForm />
      <div className="grid justify-items-start gap-2 border-t border-line pt-5">
        <p className="text-soft">New here?</p>
        <Link className="btn-line" href="/host/start">
          See what hosting on insidRS means
          <LinkPending variant="spinner" />
        </Link>
      </div>
    </main>
  );
}
