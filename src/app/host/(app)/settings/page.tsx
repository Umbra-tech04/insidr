import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/host/ActionForm";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { io } from "next/cache";
import { requireHost } from "@/lib/services/auth";
import { dayLabel } from "@/lib/ui/format";
import { getDashboard, paidUntil } from "@/lib/ui/hostData";
import { pay } from "./actions";

export const metadata: Metadata = { title: "Settings" };

const FOUNDER_DISCOUNT = 2;
const PRO_PRICE = 9;

export default function SettingsPage() {
  return (
    <>
      <HostTitle>Settings</HostTitle>
      <Lead>Your plan and your account. Guests find you while your plan is active; they pay you in cash.</Lead>
      <Suspense fallback={<p className="text-mute">Loading…</p>}>
        <Plan />
      </Suspense>
      <section className="panel grid gap-2 p-5" aria-labelledby="compare">
        <h2 id="compare" className="text-lg font-extrabold">
          The two plans
        </h2>
        <ul className="grid gap-1 text-soft">
          <li>
            <strong className="text-fg">Standard, €5 a month:</strong> 1 place, 3 tours.
          </li>
          <li>
            <strong className="text-fg">Pro, €9 a month:</strong> 3 places, unlimited tours and a Featured spot in search.
          </li>
          <li>
            <strong className="text-fg">Founding hosts:</strong> €2 off and the first 90 days free.
          </li>
        </ul>
      </section>
      <Suspense fallback={null}>
        <Account />
      </Suspense>
    </>
  );
}

async function Account() {
  await io();
  const host = await requireHost();
  return (
    <section className="panel grid gap-4 p-5" aria-labelledby="account">
      <h2 id="account" className="text-lg font-extrabold">
        Your account
      </h2>
      <dl className="grid gap-1 sm:grid-cols-[160px_minmax(0,1fr)]">
        <dt className="text-mute">Name</dt>
        <dd>{host.name}</dd>
        <dt className="text-mute">Email</dt>
        <dd className="[overflow-wrap:anywhere]">{host.email}</dd>
        <dt className="text-mute">Phone</dt>
        <dd>{host.phone || "Not given"}</dd>
      </dl>
      <p className="text-sm text-mute">Name, email, phone and password stay as you signed up with; changing them is not possible here.</p>
      <div className="flex flex-wrap gap-3">
        <Link className="btn-line" href="/host/profile">
          Edit my page
        </Link>
        <Link className="btn-line" href="/host/verify">
          Verified-local badge
        </Link>
      </div>
    </section>
  );
}

const usage = (used: number, max: number | null, word: string) =>
  max === null ? `${used} ${word}s` : `${used} of ${max} ${max === 1 ? word : `${word}s`}`;

async function Plan() {
  const { host, subscription: sub, limits } = await getDashboard();
  const until = await paidUntil(host.id);
  const proPrice = PRO_PRICE - (sub.isFounder ? FOUNDER_DISCOUNT : 0);
  return (
    <section className="panel grid gap-4 p-5" aria-label="Your plan">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <strong className="display text-3xl">{sub.plan === "PRO" ? "Pro" : "Standard"}</strong>
        {sub.active ? (
          <span className="font-bold text-ok">
            Active{until && ` until ${dayLabel(until)}`}
          </span>
        ) : (
          <span className="font-bold text-bad">Expired – guests cannot find you</span>
        )}
      </div>
      <dl className="grid gap-1 sm:grid-cols-[160px_minmax(0,1fr)]">
        <dt className="text-mute">Monthly price</dt>
        <dd>
          {sub.monthlyPrice === 0 ? "Free for now" : `€${sub.monthlyPrice}`}
          {sub.isFounder && " (founding host price)"}
        </dd>
        <dt className="text-mute">You use</dt>
        <dd>
          {usage(limits.programs.used, limits.programs.max, "tour")} · {usage(limits.locations.used, limits.locations.max, "place")}
        </dd>
      </dl>
      <ActionForm action={pay} className="grid gap-3">
        <div className="flex flex-wrap gap-3">
          <button className="btn" name="plan" value={sub.plan}>
            Pay this month
          </button>
          {sub.plan === "STANDARD" && (
            <button className="btn-line" name="plan" value="PRO">
              Upgrade to Pro – €{proPrice}
            </button>
          )}
        </div>
        <p className="text-sm text-mute">Payments are simulated in this version.</p>
      </ActionForm>
    </section>
  );
}
