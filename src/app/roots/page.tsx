import type { Metadata } from "next";
import Link from "next/link";
import { Scene } from "@/components/tourist/Scene";
import { FAMILY_ROOTS_TAG } from "@/lib/domain/tags";
import { ROOTS_PROMISE } from "@/lib/ui/roots";

export const metadata: Metadata = { title: "Find my family's village" };

const pad = "px-[max(16px,4vw)]";
// One search for the whole site: the family-roots interest on the home page lists the locals who take these visits.
const SEARCH = `/?tags=${FAMILY_ROOTS_TAG}`;

const STEPS = [
  { title: "Pick a local", text: "The search shows locals who take family-roots visits, with the days they are free." },
  {
    title: "Tell them the village and your story",
    text: "On their page, switch on \"I'm here for my family's roots\". Write the name your family used for the place, also an old one, and what you know.",
  },
  { title: "Agree on the visit", text: "They answer with a personal offer: the day, the price and what they can show you. You pay in cash on the day." },
];

/** What a family-roots visit is and how to ask for one. The search itself lives on the home page. */
export default function RootsPage() {
  return (
    <main className="overflow-x-clip pb-24">
      <section className={`relative isolate ${pad} pt-[clamp(40px,8vw,120px)] pb-10`}>
        <Scene photo="sremski-karlovci" />
        <div className="grid max-w-[660px] justify-items-start gap-[18px]">
          <h1 className="display on-scene text-[clamp(38px,5.6vw,80px)] leading-[0.94] tracking-[-0.02em]">
            Find my family&apos;s village
          </h1>
          <p className="on-scene max-w-[46ch] text-lg text-fg">
            Your family came from Vojvodina. Someone who lives nearby can spend an afternoon showing you the place.
          </p>
          <Link href={SEARCH} className="btn-accent">
            Find a local for a family visit
          </Link>
        </div>
      </section>

      <section className={`${pad} grid max-w-[960px] gap-5 pt-6`} aria-labelledby="roots-how">
        <h2 id="roots-how" className="display text-[clamp(22px,2.4vw,32px)]">
          How it works
        </h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="panel grid content-start gap-2 p-5">
              <span aria-hidden="true" className="display text-3xl text-amber">
                {i + 1}
              </span>
              <h3 className="text-lg font-extrabold">{s.title}</h3>
              <p className="text-soft">{s.text}</p>
            </li>
          ))}
        </ol>
        <p className="max-w-[70ch] border-l-4 border-amber bg-panel px-4 py-3 text-sm">{ROOTS_PROMISE}</p>
        <Link href={SEARCH} className="btn-line justify-self-start">
          See who takes family visits
        </Link>
      </section>
    </main>
  );
}
