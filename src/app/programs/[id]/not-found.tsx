import Link from "next/link";
import { LinkPending } from "@/components/ui/LinkPending";

export default function GuideNotFound() {
  return (
    <main className="mx-auto grid max-w-3xl gap-4 px-4 pt-8 pb-20">
      <h1 className="display text-[clamp(26px,4vw,36px)]">This local is not taking guests right now</h1>
      <p className="text-soft">The link may be old, or the host has paused their page.</p>
      <Link href="/" className="btn justify-self-start">
        Find another local
        <LinkPending variant="spinner" />
      </Link>
    </main>
  );
}
