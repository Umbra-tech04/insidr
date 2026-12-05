// Server-safe (no hooks, no "use client"): use these in loading.tsx files and in a page's first-read fallback.

/**
 * One skeleton block. `.skel` owns the colour and the sweep; size and place it with classes
 * (e.g. "h-4 w-2/3", "aspect-[4/3]") that mirror the real content, so the swap does not jump.
 */
export function Skel({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`skel ${className}`.trim()} style={style} aria-hidden="true" />;
}

/**
 * A secondary skeleton that loads beside the screen's own one (a sidebar, a second panel): hidden from assistive tech,
 * so a loading screen announces exactly one status (the SkelScreen) instead of one per part.
 */
export function SkelPart({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div aria-hidden="true" className={className}>
      {children}
    </div>
  );
}

/**
 * Wraps a screen-shaped skeleton (one per loading screen; use SkelPart for the other parts): announced once as loading, the blocks themselves hidden from assistive tech.
 * `className` goes on the wrapper, so it can carry the real layout classes of the screen.
 */
export function SkelScreen({ label = "Loading", className, children }: { label?: string; className?: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-label={label} aria-busy="true" className={className}>
      {children}
    </div>
  );
}
