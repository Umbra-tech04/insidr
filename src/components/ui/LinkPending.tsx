"use client";

import { useLinkStatus } from "next/link";

// No stylesheet import on purpose: the classes live in globals.css, so this costs nothing on any page.

/**
 * Feedback for a <Link> whose next page is still loading. Render it INSIDE the link: it reads the nearest one.
 * - "dot": nav items. Always rendered (6px), so the row never shifts; it lights up while pending.
 * - "bar": card links. A thin bar grows along the top edge; the card needs position: relative (.lift has it).
 * - "spinner": button-styled links (.btn …). The busy spinner after the label; also always rendered (invisible and
 *   still when idle), so the button does not grow when it starts.
 * Each waits ~120ms before it shows, so a prefetched, instant navigation does not flash.
 */
export function LinkPending({ variant = "dot" }: { variant?: "dot" | "bar" | "spinner" }) {
  const { pending } = useLinkStatus();
  if (variant === "dot") return <span className={`link-pending-dot${pending ? " is-pending" : ""}`} aria-hidden="true" />;
  if (variant === "spinner") return <span className={`spinner link-pending-spinner${pending ? " is-pending" : ""}`} aria-hidden="true" />;
  return pending ? <span className="link-pending-bar" aria-hidden="true" /> : null;
}
