"use client";

import { useEffect, useState } from "react";

/** Whether this tab has painted a page yet: resets on a full reload. */
let painted = false;

/**
 * Fades a screen in on client-side navigation only. The first page load is never faded: opacity 0 is not a
 * paint candidate, so a fade would push back first contentful paint. Server and hydrating renders both see false.
 * Opacity only, never a transform: a transformed ancestor becomes the containing block of every fixed dialog inside.
 * Use it in a template.tsx; a group template (e.g. host/(app)/template.tsx) fades only the screen below its layout.
 */
export function RouteFade({ className, children }: { className?: string; children: React.ReactNode }) {
  // Decided once, at mount. A template re-renders without remounting when a navigation happens below it;
  // re-reading `painted` then would fade the whole shell instead of only the screen that changed.
  const [fade] = useState(() => painted);
  useEffect(() => {
    painted = true;
  }, []);
  const cls = [fade ? "route-in" : "", className ?? ""].join(" ").trim();
  return <div className={cls || undefined}>{children}</div>;
}
