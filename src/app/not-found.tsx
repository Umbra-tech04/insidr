import type { Metadata } from "next";
import Link from "next/link";
import { LinkPending } from "@/components/ui/LinkPending";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto grid max-w-3xl gap-4 px-4 pt-[clamp(40px,8vw,96px)] pb-20">
      <p className="label mb-0 text-acc">404</p>
      <h1 className="display text-[clamp(34px,5vw,58px)] leading-[0.95]">No door here</h1>
      <p className="max-w-[44ch] text-lg text-soft">This page does not exist, or it has moved. The locals are still where they were.</p>
      <Link href="/" className="btn justify-self-start">
        Back to the locals
        <LinkPending variant="spinner" />
      </Link>
    </main>
  );
}
