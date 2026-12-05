import Link from "next/link";
import { BubblePhoto } from "@/components/BubblePhoto";
import { LinkPending } from "@/components/ui/LinkPending";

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
      {photoUrl && <BubblePhoto src={photoUrl} on={on} dim={!count} />}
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
    <Link href={href} scroll={false} aria-current={on ? "true" : undefined} data-tag={slug} className={`${cls} relative`} style={style}>
      {body}
      {/* The search with this interest toggled is loading: a dot lights up under the count. Out of the flow, so the label stays centred. */}
      <span className="pointer-events-none absolute bottom-[13%] left-1/2 flex -translate-x-1/2 [&>span]:ml-0">
        <LinkPending variant="dot" />
      </span>
    </Link>
  ) : (
    <span data-tag={slug} className={cls} style={style}>
      {body}
    </span>
  );
}
