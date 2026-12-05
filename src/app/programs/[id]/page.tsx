import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookBar } from "@/components/tourist/BookBar";
import { BookPanel } from "@/components/tourist/BookPanel";
import { languageName } from "@/components/tourist/languages";
import { PhotoViewer } from "@/components/tourist/PhotoViewer";
import { dayKey, durationLabel, priceModeLabel } from "@/lib/ui/format";
import { getCategories, getGuidePage, getProgram, parseSearch, placeText } from "@/lib/ui/guides";
import { FAMILY_ROOTS_TAG } from "@/lib/domain/tags";
import { parseLanguages } from "@/lib/ui/roots";
import { currentHostId } from "@/lib/ui/session";
import type { ProgramCardView } from "@/lib/views";

export async function generateMetadata({ params }: PageProps<"/programs/[id]">): Promise<Metadata> {
  const { id } = await params;
  await io(); // the service reads the clock
  const p = await getProgram(id);
  return { title: p?.host.name ?? "Not found" };
}

// Own boundary: a client-side navigation to this route needs one inside the page, not only the root loading.tsx.
export default function GuidePage(props: PageProps<"/programs/[id]">) {
  return (
    <Suspense fallback={<p className="p-8 text-mute">Loading…</p>}>
      <Guide {...props} />
    </Suspense>
  );
}

async function Guide({ params, searchParams }: PageProps<"/programs/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  await io(); // the clock is read below
  const search = parseSearch(sp, dayKey(new Date().toISOString()));
  // Only the public view (no stops, no meeting point) leaves this line.
  const [page, me, categories] = await Promise.all([getGuidePage(id), currentHostId(), getCategories()]);
  const tagLabel = (slug: string) => categories.find((c) => c.slug === slug)?.label ?? slug;
  if (!page) notFound();
  const { program, otherTours, reviews, avgRating } = page;
  const { host } = program;
  // A host cannot book themselves; the backend also refuses a request from the host's own e-mail.
  const own = me === host.id;
  const firstName = host.name.split(" ")[0];
  const [opening, ...restOfBio] = host.bio.split(/(?<=[.!?])\s+/);
  // From /roots: the family's place (today's name) and languages; the panel then asks instead of booking.
  const rootsPlace = placeText(sp.roots);
  // Coming from the family-roots interest on the home search also opens the panel in that mode, with the place still to type.
  const fromRootsSearch = [sp.tags].flat().join(",").split(",").includes(FAMILY_ROOTS_TAG);
  const roots =
    rootsPlace || fromRootsSearch
      ? {
          place: rootsPlace,
          languages: parseLanguages([sp.lang].flat().join(",")),
        }
      : undefined;
  const keep = new URLSearchParams({
    ...(search.date && { date: search.date }),
    people: String(search.people),
  });
  if (roots?.place) {
    keep.set("roots", roots.place);
    if (roots.languages.length) keep.set("lang", roots.languages.join(","));
  }
  // Agreed tours this host missed, as reported by guests; nothing is said while it is 0.
  const missed = host.noShows > 0 && (
    <span className="block font-bold text-bad">
      Missed {host.noShows} agreed {host.noShows === 1 ? "tour" : "tours"}
    </span>
  );
  const answers = host.profile.filter((p) => p.answer.trim());
  // The first photo is the main one, already shown large beside the article.
  const gallery = host.photos.filter((p) => p !== host.photoUrl);
  const photos = host.photoUrl ? [host.photoUrl, ...gallery] : gallery;
  const shift = photos.length - gallery.length;
  const tours: (ProgramCardView & { description?: string })[] = [program, ...otherTours];
  const badges = [
    host.verifiedSince && `✓ Verified local since ${host.verifiedSince}`,
    host.licensedGuide && "✓ Licensed guide",
    host.isFounder && "Founding host",
    program.badges.featured && "Featured",
  ].filter(Boolean);

  return (
    <main className="grid items-start gap-[30px] px-[max(16px,3vw)] pt-[22px] pb-32 lg:grid-cols-[minmax(0,1fr)_364px] lg:pb-20 xl:grid-cols-[minmax(260px,32%)_minmax(0,1fr)_364px]">
      <div className="relative h-[min(60vh,520px)] overflow-hidden bg-card shadow-[0_0_0_1px_var(--edge)] xl:sticky xl:top-[86px] xl:row-span-2 xl:h-[calc(100vh-110px)]">
        {host.photoUrl ? (
          <a href={host.photoUrl} data-photo={0} className="absolute inset-0 cursor-zoom-in" aria-label={`Open ${firstName}'s photos`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- host photos come from any host, no fixed domain for next/image */}
            <img src={host.photoUrl} alt={host.name} className="size-full object-cover" />
          </a>
        ) : (
          <span aria-hidden="true" className="display absolute inset-0 grid place-items-center text-[30vh] text-amber opacity-40">
            {host.name[0]}
          </span>
        )}
      </div>

      <article className="grid min-w-0 gap-[18px] lg:row-start-2 xl:col-start-2 xl:row-start-1">
        <Link href={`/?${keep}`} className="btn-line px-3 py-2 text-sm justify-self-start">
          Back to all doors
        </Link>
        <p className="font-bold text-acc">{program.location.name}</p>
        <h1 className="display text-[clamp(44px,5.6vw,96px)] leading-[0.9] tracking-[-0.02em] break-words">{host.name}</h1>
        {host.tagline && <p className="max-w-[40ch] text-xl font-bold text-soft">{host.tagline}</p>}
        {badges.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {badges.map((b) => (
              <li key={String(b)} className={`tag ${String(b).startsWith("✓") ? "border-ok text-ok" : ""}`}>
                {b}
              </li>
            ))}
          </ul>
        )}
        {opening && (
          <blockquote className="max-w-[28ch] font-display text-[clamp(22px,2.3vw,32px)] leading-[1.15] [font-variation-settings:'wdth'_105,'wght'_700]">
            “{opening}”
          </blockquote>
        )}
        {(restOfBio.length > 0 || answers.length > 0) && (
          <section className="grid gap-2">
            <h2 className="display text-[26px]">About {firstName}</h2>
            {restOfBio.length > 0 && <p className="max-w-[58ch] text-lg leading-relaxed text-soft">{restOfBio.join(" ")}</p>}
            {answers.length > 0 && (
              <dl className="mt-2 grid max-w-[58ch] gap-4">
                {answers.map((a) => (
                  <div key={a.question} className="border-l-4 border-amber pl-4">
                    <dt className="text-sm font-bold text-soft">{a.question}</dt>
                    <dd className="text-lg leading-relaxed">{a.answer}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        )}
        {gallery.length > 0 && (
          <section className="grid gap-2" aria-labelledby="host-photos">
            <h2 id="host-photos" className="display text-[26px]">
              {firstName}&apos;s photos
            </h2>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {gallery.map((src, i) => (
                <li key={src} className="aspect-[4/3] overflow-hidden bg-card shadow-[0_0_0_1px_var(--edge)]">
                  <a href={src} data-photo={i + shift} className="block size-full cursor-zoom-in">
                    {/* eslint-disable-next-line @next/next/no-img-element -- host uploads or links, no fixed domain for next/image */}
                    <img
                      src={src}
                      alt={`${firstName}'s photo ${i + 1} of ${gallery.length}`}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        <dl className="grid gap-px sm:grid-cols-3 border border-line bg-line">
          <Fact term="Local">
            {program.location.name}
            {host.verifiedSince ? `, since ${host.verifiedSince}` : ""}
          </Fact>
          <Fact term="Speaks">{host.languages.map(languageName).join(", ") || "—"}</Fact>
          <Fact term="Reviews">
            {avgRating !== null
              ? `${avgRating.toFixed(1)} ★ from ${reviews.length} ${reviews.length === 1 ? "guest" : "guests"}`
              : "No reviews yet"}
            {missed}
          </Fact>
        </dl>

        <h2 className="display mt-3 text-[26px]">What we can do together</h2>
        <div className="grid gap-3">
          {tours.map((t) => {
            const open = t.id === program.id;
            const body = (
              <>
                <span className="font-display text-[21px] leading-tight [font-variation-settings:'wdth'_110,'wght'_800]">{t.title}</span>
                <span className="display row-span-2 text-right text-[30px] text-acc">
                  €{t.priceEur}
                  <small className="mt-1 block font-body text-xs font-bold text-soft">{priceModeLabel(t.priceMode)}</small>
                </span>
                <span className="text-sm font-bold text-soft">
                  {durationLabel(t.durationMinutes)} ·{" "}
                  {t.groupType === "PRIVATE" ? "Private, just your group" : `Open group, up to ${t.maxGuests}`}
                </span>
                <span className="col-span-2 flex flex-wrap gap-1.5">
                  {t.tags.map((tag) => (
                    <span key={tag} className="tag">
                      {tagLabel(tag)}
                    </span>
                  ))}
                </span>
                {open && t.description && <p className="col-span-2 max-w-[56ch] text-soft">{t.description}</p>}
              </>
            );
            const cls = "grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 border p-[18px]";
            return open ? (
              <div key={t.id} className={`${cls} border-amber bg-panel shadow-[inset_4px_0_0_var(--amber)]`} aria-current="true">
                {body}
              </div>
            ) : (
              <Link key={t.id} href={`/programs/${t.id}?${keep}`} scroll={false} className={`${cls} border-line bg-card hover:border-fg`}>
                {body}
              </Link>
            );
          })}
        </div>

        <h2 className="display mt-3 text-[26px]">Where you meet</h2>
        <p className="max-w-[62ch] border border-line bg-panel px-[18px] py-3.5 text-soft">
          In {program.location.name}. You get the exact meeting point and {firstName}&apos;s phone number once you both agree.
        </p>

        <h2 className="display mt-3 text-[26px]">What guests said</h2>
        {avgRating !== null ? (
          <div className="flex items-center gap-4 font-semibold text-soft">
            <b className="display text-[60px] text-fg">{avgRating.toFixed(1)}</b>
            <span>
              <Stars n={Math.round(avgRating)} />
              <br />
              from {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
              {missed}
            </span>
          </div>
        ) : (
          <p className="text-soft">
            No reviews yet.
            {missed}
          </p>
        )}
        <div className="grid gap-3">
          {reviews.map((r) => (
            <blockquote key={r.id} className="max-w-[62ch] border border-edge bg-panel px-[18px] py-4">
              <Stars n={r.rating} />
              {r.text && <p className="mt-1.5">{r.text}</p>}
              <footer className="mt-1.5 text-sm font-bold text-soft">{r.authorName}</footer>
            </blockquote>
          ))}
        </div>
        <p className="text-[13px] text-soft">Guests rate their host after the tour, from their booking page.</p>
      </article>

      <aside
        id="book"
        // Capped to the window while sticky, so the send button never sits below the screen edge.
        className="panel grid scroll-mt-24 gap-4 p-[22px] lg:sticky lg:top-[86px] lg:max-h-[calc(100dvh-106px)] lg:overflow-y-auto lg:overscroll-contain lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-3"
      >
        <h2 className="display text-[25px] leading-[1.05]">
          {roots?.place ? `Ask ${firstName} about ${roots.place}` : <>Knock on {firstName}&apos;s door</>}
        </h2>
        <p className="font-bold">{program.title}</p>
        {own ? (
          <div className="grid justify-items-start gap-3">
            <p className="text-soft">This is your page. Guests book here.</p>
            <Link href="/host" className="btn-line">
              Go to my requests
            </Link>
          </div>
        ) : (
          <BookPanel
            firstName={firstName}
            slots={program.slots}
            groupType={program.groupType}
            maxGuests={program.maxGuests}
            priceEur={program.priceEur}
            priceMode={program.priceMode}
            date={search.date}
            people={search.people}
            roots={roots}
          />
        )}
      </aside>

      {!own && program.slots.length > 0 && <BookBar target="book" label={roots ? `Ask ${firstName}` : undefined} />}
      {photos.length > 0 && <PhotoViewer photos={photos} name={firstName} />}
    </main>
  );
}

function Fact({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="bg-panel px-4 py-3">
      <dt className="text-[13px] font-bold text-soft">{term}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  );
}

function Stars({ n }: { n: number }) {
  return (
    <span className="text-acc" role="img" aria-label={`${n} of 5 stars`}>
      {"★".repeat(n)}
      {"☆".repeat(5 - n)}
    </span>
  );
}
