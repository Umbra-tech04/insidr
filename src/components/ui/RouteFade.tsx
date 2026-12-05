"use client";

import { useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Fades a screen in on client-side navigation only. The first page load is never faded: opacity 0 is not a
 * paint candidate, so a fade would push back first contentful paint. Hydrating renders see the server snapshot,
 * so they render exactly what the server sent (no class), whichever template level hydrates first.
 * Opacity only, never a transform: a transformed ancestor becomes the containing block of every fixed dialog inside.
 * Use it in a template.tsx; a group template (e.g. host/(app)/template.tsx) fades only the screen below its layout.
 */
export function RouteFade({ className, children }: { className?: string; children: React.ReactNode }) {
  // true on the server and while hydrating, false for a component first mounted on the client (a navigation).
  const hydrating = useSyncExternalStore(
    subscribe,
    () => false,
    () => true,
  );
  // Decided once, at mount. A template re-renders without remounting when a navigation happens below it;
  // re-reading then would fade the whole shell instead of only the screen that changed.
  const [fade] = useState(() => !hydrating);
  const cls = [fade ? "route-in" : "", className ?? ""].join(" ").trim();
  return <div className={cls || undefined}>{children}</div>;
}
