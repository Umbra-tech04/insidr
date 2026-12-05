import Link from "next/link";

export default function BookingNotFound() {
  return (
    <main className="mx-auto grid max-w-3xl gap-4 px-4 pt-8 pb-20">
      <h1 className="display text-[clamp(26px,4vw,36px)]">We could not find this booking. Check the link in your email.</h1>
      <p>
        <Link href="/" className="link">
          Find a local
        </Link>
      </p>
    </main>
  );
}
