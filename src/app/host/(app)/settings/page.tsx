import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { ActionForm } from "@/components/host/ActionForm";
import { blockTitle } from "@/components/host/Block";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { AccountSkeleton, SettingsSkeleton } from "@/components/host/Skeletons";
import { LinkPending } from "@/components/ui/LinkPending";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { requireHost } from "@/lib/services/auth";
import { dayLabel } from "@/lib/ui/format";
import { getDashboard, paidUntil } from "@/lib/ui/hostData";
import { pay } from "./actions";

export const metadata: Metadata = { title: "Settings" };

const FOUNDER_DISCOUNT = 2;
const PLANS = [
  { id: "STANDARD", name: "Standard", price: 5, points: ["1 place", "Up to 3 tours", "Guests pay you in cash"] },
  { id: "PRO", name: "Pro", price: 9, points: ["Up to 3 places", "Unlimited tours", "A Featured spot in search"] },
] as const;

export default function SettingsPage() {
  return (
    <>
      <HostTitle>Settings</HostTitle>
      <Lead>Your plan and your account. Guests find you while your plan is active; they pay you in cash.</Lead>
      <Suspense fallback={<SettingsSkeleton />}>
        <Plans />
      </Suspense>
      <Suspense fallback={<AccountSkeleton />}>
        <Account />
      </Suspense>
    </>
  );
}

/** A usage bar: how much of the plan's allowance is taken. No bar when there is no limit. */
function Meter({ label, used, max, word }: { label: string; used: number; max: number | null; word: string }) {
  const words = (n: number) => `${n} ${n === 1 ? word : `${word}s`}`;
  return (
    <div className="grid gap-1.5">
      <div className="flex justify-between gap-3 text-sm">
        <span className="font-bold">{label}</span>
        <span className="text-soft">{max === null ? `${words(used)}, no limit` : `${used} of ${words(max)}`}</span>
      </div>
      {max !== null && (
        <div
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={used}
          className="h-2.5 border border-line bg-card"
        >
          <div className={`h-full ${used >= max ? "bg-amber" : "bg-acc"}`} style={{ width: `${Math.min(100, (used / max) * 100)}%` }} />
        </div>
      )}
    </div>
  );
}

async function Plans() {
  const { host, subscription: sub, limits } = await getDashboard();
  const until = await paidUntil(host.id);
  const price = (base: number) => base - (sub.isFounder ? FOUNDER_DISCOUNT : 0);
  const current = PLANS.find((p) => p.id === sub.plan) ?? PLANS[0];
  return (
    <>
      <section className="panel grid gap-5 border-acc p-5" aria-labelledby="plan">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="plan" className={blockTitle}>
              Your plan
            </h2>
            <strong className="display text-3xl">{current.name}</strong>
          </div>
          {sub.active ? (
            <span className="tag border-ok text-ok">Active{until && ` until ${dayLabel(until)}`}</span>
          ) : (
            <span className="tag border-bad text-bad">Expired: guests cannot find you</span>
          )}
        </div>
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div>
            <span className={blockTitle}>Monthly price</span>
            <p>
              <span className="display text-[44px] leading-none">{sub.monthlyPrice === 0 ? "Free" : `€${sub.monthlyPrice}`}</span>
              {sub.monthlyPrice !== 0 && <span className="text-soft"> a month</span>}
            </p>
            {sub.isFounder && <p className="text-sm text-soft">Founding host price</p>}
          </div>
          <div className="grid content-start gap-3">
            <Meter label="Tours" used={limits.programs.used} max={limits.programs.max} word="tour" />
            <Meter label="Places" used={limits.locations.used} max={limits.locations.max} word="place" />
          </div>
        </div>
        <ActionForm action={pay} className="grid gap-2 border-t border-edge pt-4">
          <div>
            <SubmitButton name="plan" value={sub.plan} busyLabel="Paying…" doneLabel="Paid">
              Pay this month
            </SubmitButton>
          </div>
          <p className="text-sm text-mute">Payments are simulated in this version.</p>
        </ActionForm>
      </section>

      <section className="grid gap-3" aria-labelledby="compare">
        <h2 id="compare" className="text-lg font-extrabold">
          The two plans
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {PLANS.map((p) => {
            const mine = p.id === sub.plan;
            return (
              <article key={p.id} className={`panel grid content-start gap-3 p-5 ${mine ? "border-acc" : ""}`} aria-label={`${p.name} plan`}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-xl font-extrabold">{p.name}</h3>
                  {mine && <span className="tag border-acc text-acc">Your plan</span>}
                </div>
                <p>
                  <span className="display text-[34px] leading-none">€{price(p.price)}</span>
                  <span className="text-soft"> a month</span>
                </p>
                <ul className="grid gap-1 text-soft">
                  {p.points.map((point) => (
                    <li key={point} className="before:mr-2 before:text-acc before:content-['–']">
                      {point}
                    </li>
                  ))}
                </ul>
                {p.id === "PRO" && !mine && (
                  <ActionForm action={pay} className="grid gap-2">
                    <div>
                      <SubmitButton name="plan" value="PRO" busyLabel="Upgrading…">
                        Upgrade to Pro – €{price(p.price)}
                      </SubmitButton>
                    </div>
                  </ActionForm>
                )}
              </article>
            );
          })}
        </div>
        <p className="border border-dashed border-line bg-card px-4 py-3">
          <strong>Founding hosts:</strong> €{FOUNDER_DISCOUNT} off every month and the first 90 days free.
          {sub.isFounder && <span className="font-bold text-acc"> You are one.</span>}
        </p>
      </section>
    </>
  );
}

async function Account() {
  await io();
  const host = await requireHost();
  const rows: [string, string][] = [
    ["Name", host.name],
    ["Email", host.email],
    ["Phone", host.phone || "Not given"],
  ];
  return (
    <section className="panel grid gap-4 p-5" aria-labelledby="account">
      <h2 id="account" className="text-lg font-extrabold">
        Your account
      </h2>
      <dl className="grid border border-line">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b border-line px-4 py-3 last:border-b-0">
            <dt className="text-sm text-soft">{label}</dt>
            <dd className="font-bold [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-mute">Name, email, phone and password stay as you signed up with; changing them is not possible here.</p>
      <div className="flex flex-wrap gap-3">
        <Link className="btn-line" href="/host/profile">
          Edit my page
          <LinkPending variant="spinner" />
        </Link>
        <Link className="btn-line" href="/host/verify">
          Verified-local badge
          <LinkPending variant="spinner" />
        </Link>
      </div>
    </section>
  );
}
