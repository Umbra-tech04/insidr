import Link from "next/link";
import { Suspense } from "react";
import { LinkPending } from "@/components/ui/LinkPending";
import { dayLabel } from "@/lib/ui/format";
import { getDashboard, paidUntil } from "@/lib/ui/hostData";
import { currentHostId } from "@/lib/ui/session";
import { TopNav } from "./TopNav";

export function TopBar() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-[var(--topbg)] backdrop-blur-md">
      <div className="relative flex items-center justify-between gap-4 px-[clamp(12px,4vw,52px)] py-3">
        <Link href="/" className="mark" aria-label="insidRS, home">
          insidRS
        </Link>
        {/* The session cookie is read at request time, so it streams in after the static bar. */}
        <Suspense fallback={<TopNavPlaceholder />}>
          <WithAccount />
        </Suspense>
      </div>
    </header>
  );
}

/** Shown until the session is read: the same links, without the active mark (which needs the current path). */
function TopNavPlaceholder() {
  return (
    <div className="flex items-center gap-1.5">
      {[
        ["/", "Find a local"],
        ["/roots", "Family village"],
        ["/host", "I'm hosting"],
      ].map(([href, label]) => (
        <Link key={href} href={href} className="hidden border border-line bg-card px-3.5 py-2 text-sm font-bold md:block">
          {label}
          <LinkPending variant="dot" />
        </Link>
      ))}
      <span className="border border-line bg-card px-3 py-2 text-sm font-bold text-mute md:hidden">Menu</span>
    </div>
  );
}

async function WithAccount() {
  if (!(await currentHostId())) return <TopNav account={null} />;
  const d = await getDashboard();
  const until = await paidUntil(d.host.id);
  const plan = d.subscription.plan === "PRO" ? "Pro" : "Standard";
  return (
    <TopNav
      account={{
        name: d.host.name,
        photoUrl: d.host.photoUrl,
        plan: d.subscription.active ? `${plan} plan, active${until ? ` until ${dayLabel(until)}` : ""}` : `${plan} plan, expired`,
        active: d.subscription.active,
        requests: d.requests.filter((r) => r.status === "REQUESTED").length,
        visitorHref: d.programs[0] ? `/programs/${d.programs[0].id}` : null,
      }}
    />
  );
}
