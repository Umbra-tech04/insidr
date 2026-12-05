import type { Metadata } from "next";
import { io } from "next/cache";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Select } from "@/components/Select";
import { DayPicker } from "@/components/tourist/DayPicker";
import { andList, languageName } from "@/components/tourist/languages";
import { PeopleStepper } from "@/components/tourist/PeopleStepper";
import { Scene } from "@/components/tourist/Scene";
import { dayKey, dayLabel, timeLabel } from "@/lib/ui/format";
import { findLocals, parseSearch, PEOPLE_MAX, placeText, searchGuides, type Local } from "@/lib/ui/guides";
import { findPlace, parseLanguages, placesWithLocals, ROOTS_LANGUAGES, ROOTS_PROMISE, type RootsLang } from "@/lib/ui/roots";

export const metadata: Metadata = { title: "Find my family's village" };

const pad = "px-[max(16px,4vw)]";

export default function RootsPage({ searchParams }: PageProps<"/roots">) {
  return (
    <main className="overflow-x-clip pb-24">
      <section className={`relative isolate ${pad} pt-[clamp(40px,8vw,120px)] pb-10`}>
        <Scene photo="sremski-karlovci" />
        <div className="grid max-w-[660px] gap-[18px]">
          <h1 className="display on-scene text-[clamp(38px,5.6vw,80px)] leading-[0.94] tracking-[-0.02em]">
            Find my family&apos;s village
          </h1>
          <p className="on-scene max-w-[46ch] text-lg text-fg">
            Tell us where your family came from. Someone who lives nearby can spend an afternoon showing you the place.
          </p>
          <p className="on-scene max-w-[60ch] text-sm text-fg">{ROOTS_PROMISE}</p>
        </div>
      </section>
      <Suspense fallback={<p className={`${pad} py-8 text-mute`}>Finding who lives nearby…</p>}>
        <Roots searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

type Query = {
  place: string;
  languages: RootsLang[];
  date?: string;
  people: number;
};

function rootsHref(q: Query) {
  const u = new URLSearchParams({ place: q.place });
  for (const l of q.languages) u.append("lang", l);
  if (q.date) u.set("date", q.date);
  u.set("people", String(q.people));
  return `/roots?${u}`;
}

async function Roots({ searchParams }: { searchParams: PageProps<"/roots">["searchParams"] }) {
  const sp = await searchParams;
  await io(); // the clock may only be read at request time
  const today = dayKey(new Date().toISOString());
  const { date, people } = parseSearch(sp, today);
  const q: Query = {
    place: placeText(sp.place),
    languages: parseLanguages([sp.lang].flat().join(",")),
    date,
    people,
  };
  const [found, areas] = await Promise.all([
    q.place ? findLocals(q) : null,
    // Areas where a local has any bookable time, for the place list.
    searchGuides({ people: 1, tags: [] }).then((r) => r.places.map((p) => ({ slug: p.location.slug, name: p.location.name, guides: p.guides }))),
  ]);

  return (
    <>
      <RootsForm key={rootsHref(q)} q={q} today={today} areas={areas} />
      {found && <Results q={q} {...found} />}
    </>
  );
}

function RootsForm({ q, today, areas }: { q: Query; today: string; areas: { slug: string; name: string; guides: number }[] }) {
  const cap = "label";
  const options = placesWithLocals(areas);
  const known = findPlace(q.place)?.name;
  // A typed or old link value that is not on the list stays chosen, so the results below match the form.
  const chosen = options.some((o) => o.value === known) ? known : q.place || undefined;
  if (chosen && chosen !== known) options.unshift({ value: chosen, label: chosen, area: "" });
  const withLocals = areas.filter((a) => a.guides > 0);
  return (
    <Form action="/roots" className={`${pad} grid max-w-[760px] gap-5 pt-6 pb-10`}>
      <h2 className="display text-[clamp(22px,2.4vw,32px)]">Tell us what you know</h2>
      {options.length > 0 && (
        <div>
          <label className={cap} htmlFor="roots-place">
            Town or village
          </label>
          <Select id="roots-place" name="place" options={options} defaultValue={chosen} />
          <p className="mt-1 text-sm text-soft">
            Only places with a local nearby:{" "}
            {withLocals.map((a) => `${a.name} ${a.guides} ${a.guides === 1 ? "local" : "locals"}`).join(" · ")}. Old names are in brackets.
          </p>
        </div>
      )}
      <fieldset>
        <legend className={cap}>Languages you speak</legend>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(ROOTS_LANGUAGES) as RootsLang[]).map((l) => (
            <label
              key={l}
              className="flex cursor-pointer items-center gap-2 border border-line bg-card px-3 py-2 text-sm font-bold hover:border-fg has-[:checked]:border-amber has-[:checked]:bg-amber has-[:checked]:text-onamber has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-amber"
            >
              <input type="checkbox" name="lang" value={l} defaultChecked={q.languages.includes(l)} className="accent-[var(--onamber)]" />
              {ROOTS_LANGUAGES[l]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-5">
        <div className="relative min-w-[220px] flex-1">
          <span className={cap} id="roots-when">
            When (optional)
          </span>
          <DayPicker value={q.date} min={today} labelId="roots-when" submit={false} className="border border-line bg-card px-3 py-1.5" />
        </div>
        <div>
          <span className={cap} id="roots-people">
            People
          </span>
          <PeopleStepper value={q.people} max={PEOPLE_MAX} labelId="roots-people" />
        </div>
      </div>
      {options.length > 0 ? (
        <button type="submit" className="btn-accent justify-self-start">
          Find locals nearby
        </button>
      ) : (
        <p className="border border-line bg-panel px-4 py-3 font-bold">No locals are registered yet</p>
      )}
    </Form>
  );
}

function Results({ q, place, locals }: { q: Query } & Awaited<ReturnType<typeof findLocals>>) {
  const renamed = place && q.place.localeCompare(place.name, "en", { sensitivity: "base" }) !== 0;
  const people = `${q.people} ${q.people === 1 ? "person" : "people"}`;
  return (
    <section className={`${pad} grid max-w-[960px] gap-4`} aria-labelledby="roots-results">
      <h2 id="roots-results" className="display text-[clamp(22px,2.4vw,32px)]">
        {place ? `Locals near ${place.name}` : "Locals in the region"}
      </h2>
      {renamed && (
        <p className="font-bold">
          {q.place} is today&apos;s {place.name}.
        </p>
      )}
      {!place && (
        <p className="border-l-4 border-amber bg-panel px-4 py-3">
          We do not know this place by name yet. These locals live in the region and can tell you if they know it.
        </p>
      )}
      <p className="font-semibold text-soft" aria-live="polite">
        {locals.length} {locals.length === 1 ? "local" : "locals"} free for {people}
        {q.date && ` on ${dayLabel(`${q.date}T12:00:00Z`)}`}
      </p>
      {locals.length ? (
        <ul className="grid gap-3">
          {locals.map((l) => (
            <LocalRow key={l.host.id} l={l} q={q} roots={place?.name ?? q.place} />
          ))}
        </ul>
      ) : (
        <div className="grid justify-items-start gap-3 border border-dashed border-edge p-7">
          <p className="font-semibold text-soft">No local is free then.</p>
          {q.date && (
            <Link href={rootsHref({ ...q, date: undefined })} className="btn-line">
              Show any day
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

function LocalRow({ l, q, roots }: { l: Local; q: Query; roots: string }) {
  const first = l.host.name.split(" ")[0];
  const others = l.languages.filter((c) => !(l.shared as string[]).includes(c)).map(languageName);
  const ask = new URLSearchParams({
    ...(q.date && { date: q.date }),
    people: String(q.people),
    roots,
  });
  if (q.languages.length) ask.set("lang", q.languages.join(","));
  return (
    <li className="panel grid grid-cols-[64px_minmax(0,1fr)] gap-x-4 gap-y-3 p-4 sm:grid-cols-[88px_minmax(0,1fr)_auto]">
      <div className="relative size-16 overflow-hidden bg-card sm:size-[88px]">
        {l.host.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- host photos come from any host, no fixed domain for next/image
          <img src={l.host.photoUrl} alt="" className="size-full object-cover" />
        ) : (
          <span aria-hidden="true" className="display grid size-full place-items-center text-3xl text-amber">
            {l.host.name[0]}
          </span>
        )}
      </div>
      <div className="grid min-w-0 content-start gap-1">
        <h3 className="display text-[22px]">{l.host.name}</h3>
        <p className="text-sm font-bold text-soft">{l.location.name}</p>
        {l.shared.length > 0 && <p className="font-bold text-acc">Speaks {andList(l.shared.map((c) => ROOTS_LANGUAGES[c]))} with you</p>}
        {others.length > 0 && (
          <p className="text-sm text-soft">
            {l.shared.length ? "Also speaks" : "Speaks"} {andList(others)}
          </p>
        )}
        {l.bio && <p className="line-clamp-3 text-soft">{l.bio}</p>}
        {l.nextSlot && (
          <p className="text-sm font-semibold text-soft">
            Next free: {dayLabel(l.nextSlot.startsAt)}, {timeLabel(l.nextSlot.startsAt)}
          </p>
        )}
      </div>
      <Link href={`/programs/${l.firstProgramId}?${ask}`} className="btn-accent col-span-full self-center sm:col-span-1">
        Ask {first}
      </Link>
    </li>
  );
}
