import type { Metadata } from "next";
import Link from "next/link";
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
      {process.env.DEV_TOOLS === "true" && (
        <p className="text-sm text-mute">Demo login: demo@insidr.app / demo1234</p>
      )}
      <p>
        New here?{" "}
        <Link className="link" href="/host/start">
          See what hosting on insidrs means
        </Link>
      </p>
    </main>
  );
}
