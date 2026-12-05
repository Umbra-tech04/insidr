import Link from "next/link";
import { LinkPending } from "@/components/ui/LinkPending";
import { priceModeLabel } from "@/lib/ui/format";
import type { GuideCard as Guide } from "@/lib/ui/guides";

/** One host on the search grid: name, place, verified or not, and the price in the bottom-right corner. The rest is on the host page. */
export function GuideCard({ g, href }: { g: Guide; href: string }) {
  const { host, badges } = g;
  return (
    <Link
      href={href}
      className={`relative isolate block aspect-[3/4] overflow-hidden bg-card text-fg lift [&:not(:hover,:focus-visible)]:shadow-[0_0_0_1px_var(--edge)] ${
        badges.featured ? "sm:col-span-2 sm:aspect-auto sm:min-h-[330px]" : ""
      }`}
    >
      {host.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- host photos come from any host, no fixed domain for next/image
        <img src={host.photoUrl} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <span aria-hidden="true" className="display absolute inset-x-0 top-0 bottom-1/3 grid place-items-center text-[120px] text-amber opacity-50">
          {host.name[0]}
        </span>
      )}
      {/* Page-colour fade under the text, dark enough to read even on a bright sky. */}
      <span
        className="absolute inset-0 bg-[linear-gradient(180deg,transparent_26%,color-mix(in_srgb,var(--bg)_74%,transparent)_50%,color-mix(in_srgb,var(--bg)_96%,transparent)_76%)]"
        aria-hidden="true"
      />
      {badges.featured && (
        <span className="tag absolute top-3.5 left-3.5 z-10 border-transparent bg-amber text-onamber">Featured</span>
      )}
      <span className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-2">
        <span className="grid min-w-0 gap-1.5 pb-4 pl-[18px] text-sm leading-snug text-soft">
          <b className="display text-[30px] text-fg">{host.name}</b>
          <span>{g.location.name}</span>
          {badges.verifiedSince ? (
            <span className="font-bold text-ok">✓ Verified local</span>
          ) : badges.licensedGuide ? (
            <span className="font-bold text-ok">✓ Licensed guide</span>
          ) : (
            <span className="text-mute">Not verified yet</span>
          )}
        </span>
        <span className="price flex-none text-right">
          <small className="block font-body text-[11px] font-extrabold">from</small>€{g.fromPriceEur}
          <small className="block font-body text-[11px] font-extrabold">{priceModeLabel(g.priceMode)}</small>
        </span>
      </span>
      {/* While the host page loads: a thin bar grows along the card's top edge (.lift makes the card relative). */}
      <LinkPending variant="bar" />
    </Link>
  );
}
