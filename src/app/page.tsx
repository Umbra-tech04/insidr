import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { CategoryBubble } from "@/components/tourist/CategoryBubble";
import { ExploreSkeleton } from "@/components/tourist/ExploreSkeleton";
import { GuideCard } from "@/components/tourist/GuideCard";
import { Scene, type ScenePhoto } from "@/components/tourist/Scene";
import { SearchBar } from "@/components/tourist/SearchBar";
import { SearchNavProvider, SearchResults } from "@/components/tourist/SearchNav";
import { LinkPending } from "@/components/ui/LinkPending";
import { dayKey, dayLabel } from "@/lib/ui/format";
import { getCategories, PEOPLE_MAX, parseSearch, searchGuides, searchHref, type SearchInput } from "@/lib/ui/guides";

// The root template does not apply to the root segment's own page.
export const metadata: Metadata = { title: { absolute: "Explore · insidRS" } };

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="overflow-x-clip pb-24">
      <section className="relative isolate px-[max(16px,4vw)] pt-[clamp(28px,5vw,64px)] pb-10">
        {/* No DOM of its own, so the scene stays the hero's first child. */}
        <Suspense>
          <HeroScene searchParams={searchParams} />
        </Suspense>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[-2vw] left-[-1.5vw] -z-1 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--amber)_50%,transparent),color-mix(in_srgb,var(--ember)_8%,transparent)_78%,transparent)] bg-clip-text font-display text-[15vw] leading-[0.8] tracking-[-0.04em] whitespace-nowrap text-transparent uppercase select-none [font-variation-settings:'wdth'_150,'wght'_900]"
        >
          insidRS
        </div>
        <div className="grid max-w-[660px] gap-[18px] pt-[clamp(30px,6.5vw,104px)]">
          <h1 className="display on-scene text-[clamp(38px,5.6vw,86px)] leading-[0.94] tracking-[-0.02em]">Knock on a local&apos;s door</h1>
          <p className="on-scene max-w-[44ch] text-lg text-fg">
            Bakers, students, winemakers, fishermen. People who live here and have time for you. Say where, when and how many of you.
          </p>
        </div>
      </section>
      {/* The hero is static; only this part waits for the request (first load: shaped like the cards below). */}
      <Suspense fallback={<ExploreSkeleton />}>
        <Explore searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// The chosen place's photo; Vojvodina when there is none.
const PHOTOS: Record<string, ScenePhoto> = { "novi-sad": "novi-sad", "fruska-gora-villages": "fruska-gora" };

async function HeroScene({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const where = [(await searchParams).where].flat()[0] ?? "";
  return <Scene photo={Object.hasOwn(PHOTOS, where) ? PHOTOS[where] : "vojvodina"} />;
}

const pad = "px-[max(16px,4vw)]";
const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

async function Explore({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const sp = await searchParams;
  await io(); // the clock may only be read at request time
  const today = dayKey(new Date().toISOString());
  const categories = await getCategories();
  const slugs = categories.map((c) => c.slug);
  const s = parseSearch(sp, today, slugs);
  const r = await searchGuides(s, slugs);
  // Unknown places are dropped, so every link below starts from the cleaned search.
  const search: SearchInput = { ...s, where: r.where?.slug };
  const most = Math.max(1, ...Object.values(r.tagCounts));
  const cardQuery = new URLSearchParams({
    ...(search.date && { date: search.date }),
    people: String(search.people),
  });

  return (
    <SearchNavProvider>
      <section className={`${pad} grid items-center gap-x-10 gap-y-6 pt-5 pb-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]`}>
        <div className="grid max-w-[660px] gap-2.5">
          <SearchBar
            key={searchHref(search)}
            where={search.where ?? null}
            date={search.date}
            people={search.people}
            tags={search.tags}
            today={today}
            places={r.places}
            total={r.total}
            maxPeople={PEOPLE_MAX}
          />
          <nav className="flex flex-wrap gap-2" aria-label="Places and how many locals are free in each">
            {r.places.map(({ location, guides }) => (
              <Place
                key={location.slug}
                href={searchHref(search, { where: location.slug })}
                on={search.where === location.slug}
                count={guides}
              >
                {location.name}
              </Place>
            ))}
            <Place href={searchHref(search, { where: undefined })} on={!search.where} count={r.total}>
              Anywhere
            </Place>
          </nav>
          <section
            aria-labelledby="roots-entry"
            className="mt-3 grid items-center gap-x-5 gap-y-3 border-2 border-amber bg-panel p-4 sm:grid-cols-[minmax(0,1fr)_auto]"
          >
            <div className="grid gap-1">
              <h2 id="roots-entry" className="display text-[22px] leading-tight">
                Looking for the village your family came from?
              </h2>
              <p className="text-soft">Tell us the place. A local who lives nearby can show you around for an afternoon.</p>
            </div>
            <Link href="/roots" className="btn-accent">
              Find my family&apos;s village
              <LinkPending variant="spinner" />
            </Link>
          </section>
        </div>
        <nav className="flex max-w-[470px] flex-wrap content-center justify-center gap-1 justify-self-center" aria-label="What you like">
          {categories.map((c) => {
            const n = r.tagCounts[c.slug] ?? 0;
            const on = search.tags.includes(c.slug);
            return (
              <CategoryBubble
                key={c.slug}
                {...c}
                count={n}
                on={on}
                size={n ? Math.round(98 + (26 * n) / most) : 90}
                href={searchHref(search, { tags: on ? search.tags.filter((x) => x !== c.slug) : [...search.tags, c.slug] })}
              />
            );
          })}
        </nav>
      </section>

      <SearchResults>
        <div className={`${pad} flex flex-wrap items-baseline justify-between gap-3 pb-4`}>
          <h2 className="display text-[clamp(22px,2.4vw,32px)]">{r.where ? `Doors in ${r.where.name}` : "Doors open now"}</h2>
          <p className="font-semibold text-soft" aria-live="polite">
            {r.guides.length} {r.guides.length === 1 ? "local" : "locals"} free for {people(search.people)}
            {search.date && ` on ${dayLabel(`${search.date}T12:00:00Z`)}`}
          </p>
        </div>
        <section className={`${pad} grid grid-cols-[repeat(auto-fill,minmax(248px,1fr))] gap-[18px]`} aria-label="Locals">
          {r.guides.map((g) => (
            <GuideCard key={g.host.id} g={g} href={`/programs/${g.firstProgramId}?${cardQuery}`} />
          ))}
          {r.guides.length === 0 && (
            <div className="col-span-full grid justify-items-start gap-3 border border-dashed border-edge p-7">
              <p className="font-semibold text-soft">No one is free then. Try another day, fewer people or fewer interests.</p>
              <Link href="/" className="btn-line">
                Clear filters
                <LinkPending variant="spinner" />
              </Link>
            </div>
          )}
        </section>
      </SearchResults>
    </SearchNavProvider>
  );
}

function Place({ href, on, count, children }: { href: string; on: boolean; count: number; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={on ? "true" : undefined}
      className={`relative flex items-center gap-2.5 border py-1.5 pr-1.5 pl-3.5 text-sm font-bold ${
        on ? "border-amber bg-amber text-onamber" : `border-line bg-card hover:border-fg ${count ? "" : "text-mute"}`
      }`}
    >
      {children}
      <b className={`min-w-7 px-1.5 py-0.5 text-center ${on ? "bg-onamber text-amber" : "bg-panel"}`}>{count}</b>
      {/* The search for this place is loading: a bar grows along the chip's top edge. */}
      <LinkPending variant="bar" />
    </Link>
  );
}
