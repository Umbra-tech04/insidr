import type { Metadata } from "next";
import Link from "next/link";
import { LinkPending } from "@/components/ui/LinkPending";

export const metadata: Metadata = { title: "Become a host" };

const GETS = [
  ["Your own page", "Guests choose a person, not a route. Your page shows who you are, in your words."],
  ["Requests in one place", "Accept, suggest another time or decline. Agreed tours come with the guest's phone number."],
  ["Cash on the spot", "Guests pay you in cash when you meet. No payments in the app."],
  ["No commission", "You pay a small monthly plan. What guests pay is yours."],
];

export default function StartPage() {
  return (
    <main className="plain mx-auto grid max-w-3xl gap-8 px-4 pb-24 pt-10">
      <div className="grid gap-3">
        <h1 className="display text-[clamp(34px,5vw,58px)] tracking-tight">Become a host</h1>
        <p className="max-w-[60ch] text-lg text-soft">
          Show visitors the Vojvodina you know. You decide when you have time, how many guests come and what it costs.
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {GETS.map(([title, text]) => (
          <li key={title} className="panel grid gap-1 p-5">
            <strong className="text-lg">{title}</strong>
            <span className="text-soft">{text}</span>
          </li>
        ))}
      </ul>
      <section className="grid gap-3" aria-labelledby="plans">
        <h2 id="plans" className="text-2xl font-extrabold">
          Plans
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="panel grid gap-1 p-5">
            <strong className="text-lg">Standard</strong>
            <span className="display text-3xl">€5</span>
            <span className="text-soft">a month · 1 place · 3 tours</span>
          </div>
          <div className="panel grid gap-1 p-5">
            <strong className="text-lg">Pro</strong>
            <span className="display text-3xl">€9</span>
            <span className="text-soft">a month · 3 places · unlimited tours · a Featured spot in search</span>
          </div>
        </div>
        <p className="note-ok">Founding hosts get €2 off every month and the first 90 days free.</p>
      </section>
      <div className="flex flex-wrap items-center gap-4">
        <Link className="btn" href="/host/register">
          Start hosting
          <LinkPending variant="spinner" />
        </Link>
        <Link className="btn-line" href="/host/login">
          Log in
          <LinkPending variant="spinner" />
        </Link>
      </div>
    </main>
  );
}
