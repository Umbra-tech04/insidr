// No "use client" and no stylesheet: these render anywhere, server components and marketing pages included.

/** Work in progress. A CSS ring (.spinner in globals.css) sized to the text next to it. */
export function Spinner({ className = "" }: { className?: string }) {
  return <span className={`spinner ${className}`.trim()} aria-hidden="true" />;
}

/** The check that replaces the spinner when the work is done. */
export function DoneCheck({ size = 16 }: { size?: number }) {
  return (
    <svg className="done-pop" width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m3 8.5 3.2 3.2L13 4.8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" />
    </svg>
  );
}
