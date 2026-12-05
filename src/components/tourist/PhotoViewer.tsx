"use client";

import { useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/ui/icons";

/**
 * Full-screen photo view for links marked data-photo="<index>" anywhere on the page.
 * Without JavaScript those links simply open the photo. The native modal dialog keeps focus inside and closes on Esc.
 * A large photo can take a moment: a spinner holds its place, and the photo fades in (opacity only) once it has loaded.
 */
export function PhotoViewer({ photos, name }: { photos: string[]; name: string }) {
  const [at, setAt] = useState<number | null>(null);
  // The photo that has finished loading (or failed); any other one shows the spinner.
  const [ready, setReady] = useState<string | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const startX = useRef<number | null>(null);
  const n = photos.length;

  useEffect(() => {
    const open = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[data-photo]");
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      setAt(Number(link.dataset.photo));
      ref.current?.showModal();
    };
    document.addEventListener("click", open);
    return () => document.removeEventListener("click", open);
  }, []);

  const go = (step: number) => setAt((i) => (i === null ? i : (i + step + n) % n));
  const btn = "btn-line grid size-12 place-items-center bg-card p-0 text-2xl";

  return (
    <dialog
      ref={ref}
      aria-label={`${name}'s photos`}
      onClose={() => setAt(null)}
      onKeyDown={(e) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (step) {
          e.preventDefault();
          go(step);
        }
      }}
      onPointerDown={(e) => (startX.current = e.clientX)}
      onPointerUp={(e) => {
        const dx = startX.current === null ? 0 : e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
      className="m-0 size-full max-h-none max-w-none touch-pan-y bg-bg p-0 text-fg backdrop:bg-bg"
    >
      {at !== null && (
        <div className="grid size-full grid-rows-[auto_minmax(0,1fr)_auto] gap-3 p-[max(12px,2vw)]">
          <div className="flex items-center justify-between gap-3">
            <p className="font-bold text-soft" aria-live="polite">
              {at + 1} / {n}
            </p>
            <button type="button" className="btn-line bg-card" onClick={() => ref.current?.close()} autoFocus>
              Close
            </button>
          </div>
          <div className="relative grid min-h-0 place-items-center">
            {ready !== photos[at] && (
              <span className="absolute text-3xl text-soft" role="status" aria-label="Loading the photo">
                <Spinner />
              </span>
            )}
            {/* Keyed, so every photo gets its own element and its own load event, even from the cache. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- host uploads or links, no fixed domain for next/image */}
            <img
              key={photos[at]}
              src={photos[at]}
              alt={`${name}'s photo ${at + 1} of ${n}`}
              draggable={false}
              onLoad={() => setReady(photos[at])}
              onError={() => setReady(photos[at])}
              className={`size-full object-contain transition-opacity duration-150 select-none ${ready === photos[at] ? "" : "opacity-0"}`}
            />
          </div>
          {n > 1 && (
            <div className="flex justify-center gap-3">
              <button type="button" className={btn} aria-label="Previous photo" onClick={() => go(-1)}>
                ‹
              </button>
              <button type="button" className={btn} aria-label="Next photo" onClick={() => go(1)}>
                ›
              </button>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
