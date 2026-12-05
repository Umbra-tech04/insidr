import Link from "next/link";

type Props = {
  slug: string;
  label: string;
  photoUrl: string | null;
  /** Locals free for this interest; 0 makes the bubble grey and not clickable. */
  count: number;
  on: boolean;
  /** Where a click goes (the search with this interest toggled). */
  href: string;
  size: number;
};

/**
 * One interest on the home page. With a photo, the picture fills the circle under a page-colour wash that keeps the label
 * readable even on a white sky; the wash sits on the bubble's solid card colour, so a missing file still reads fine.
 */
export function CategoryBubble({ slug, label, photoUrl, count, on, href, size }: Props) {
  const body = (
    <>
      {photoUrl && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- small decorative photo; the admin may upload any size */}
          <img
            src={photoUrl}
            alt=""
            loading="lazy"
            className={`absolute inset-0 -z-2 size-full object-cover ${count ? "" : "opacity-35 grayscale"}`}
          />
          <span
            aria-hidden="true"
            className={`absolute inset-0 -z-1 ${
              on
                ? "bg-[color-mix(in_srgb,color-mix(in_srgb,var(--amber)_25%,var(--bg))_82%,transparent)]"
                : "bg-[color-mix(in_srgb,var(--bg)_72%,transparent)]"
            }`}
          />
          {/* The ring sits on top of the photo; the .bubble inset shadow would be hidden under it. */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 rounded-full ${
              on
                ? "shadow-[inset_0_0_0_3px_var(--amber)]"
                : count
                  ? "shadow-[inset_0_0_0_1px_var(--strong)] group-hover:shadow-[inset_0_0_0_2px_var(--fg)]"
                  : "shadow-[inset_0_0_0_1px_var(--edge)]"
            }`}
          />
        </>
      )}
      <span className={photoUrl ? "relative [text-shadow:0_1px_3px_var(--bg)]" : undefined}>
        {label}
        <small className={`mt-0.5 block text-xs ${photoUrl ? "opacity-90" : "opacity-70"}`}>{count}</small>
      </span>
    </>
  );
  const cls = `bubble group m-1 px-2 text-sm ${
    photoUrl ? `relative isolate overflow-hidden ${count ? "" : "is-off"}` : `${on ? "is-on" : ""} ${count ? "" : "is-off"}`
  }`;
  const style = { width: size, height: size };

  return count ? (
    <Link href={href} scroll={false} aria-current={on ? "true" : undefined} data-tag={slug} className={cls} style={style}>
      {body}
    </Link>
  ) : (
    <span data-tag={slug} className={cls} style={style}>
      {body}
    </span>
  );
}
