"use client";

import { useEffect } from "react";

// Renders inside the host frame, so the sidebar stays usable when one page fails.
export default function HostError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="grid gap-4">
      <h1 className="display text-[clamp(34px,4.4vw,58px)] tracking-tight">Something went wrong</h1>
      <p className="max-w-[62ch] text-lg text-soft">
        This page could not load. Nothing you saved is lost. Try again, or pick another page on the left.
      </p>
      <div>
        <button className="btn" onClick={() => retry()}>
          Try again
        </button>
      </div>
    </div>
  );
}
