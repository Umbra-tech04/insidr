/**
 * A picture filling a round .bubble: the image, a page-colour wash that keeps the label readable (AA even on a white flag
 * or a white sky), and the ring on top, where the .bubble inset shadow would be hidden. Every layer is round itself, so the
 * parent may let a badge stick out; it needs `relative isolate` and `group` for the hover ring, and its label `relative`.
 */
export function BubblePhoto({ src, on = false, dim = false }: { src: string; on?: boolean; dim?: boolean }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- small decorative picture of any size */}
      <img src={src} alt="" loading="lazy" className={`absolute inset-0 -z-2 size-full rounded-full object-cover ${dim ? "opacity-35 grayscale" : ""}`} />
      <span
        aria-hidden="true"
        className={`absolute inset-0 -z-1 rounded-full ${
          on
            ? "bg-[color-mix(in_srgb,color-mix(in_srgb,var(--amber)_25%,var(--bg))_82%,transparent)]"
            : "bg-[color-mix(in_srgb,var(--bg)_72%,transparent)]"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-full ${
          on
            ? "shadow-[inset_0_0_0_3px_var(--amber)]"
            : dim
              ? "shadow-[inset_0_0_0_1px_var(--edge)]"
              : "shadow-[inset_0_0_0_1px_var(--strong)] group-hover:shadow-[inset_0_0_0_2px_var(--fg)]"
        }`}
      />
    </>
  );
}
