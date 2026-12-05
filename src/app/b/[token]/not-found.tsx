import Link from "next/link";
import { LinkPending } from "@/components/ui/LinkPending";

export default function BookingNotFound() {
  return (
    <main className="mx-auto grid max-w-3xl gap-4 px-4 pt-8 pb-20">
      <h1 className="display text-[clamp(26px,4vw,36px)]">We could not find this booking</h1>
      <p className="text-soft">Check the link in your email.</p>
      <Link href="/" className="btn justify-self-start">
        Find a local
        <LinkPending variant="spinner" />
      </Link>
    </main>
  );
}
