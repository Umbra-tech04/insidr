import type { Metadata } from "next";
import { CATEGORY_PHOTO_CREDITS } from "@/lib/ui/categoryPhotoCredits";
import { HOST_PHOTO_CREDITS } from "@/lib/ui/hostPhotoCredits";

export const metadata: Metadata = { title: "Photo credits" };

// The place photos are CC-licensed: the licence asks us to name the author and link the source. Keep in step with public/places/CREDITS.md.
const PHOTOS = [
  { place: "Novi Sad", title: "Petrovaradin Fortress", author: "BojanPavlukovic", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Gornja_i_donja_Petrovaradinska_tvr%C4%91ava_sa_podgra%C4%91em_-_Petrovaradin_Fortress_10.jpg" },
  { place: "Sremski Karlovci", title: "Sremski Karlovci", author: "Redondoli", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Sremski_Karlovci_Srbija.jpg" },
  { place: "Fruška Gora", title: "Grgeteg monastery vineyard", author: "Lukder", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Grgeteg_monastery_vineyard_on_Fru%C5%A1ka_Gora.jpg" },
  { place: "Subotica and Palić", title: "Lake Palić", author: "Ivanavpopov", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:%D0%88%D0%B5%D0%B7%D0%B5%D1%80%D0%BE_%D0%9F%D0%B0%D0%BB%D0%B8%D1%9B,_%D0%BF%D0%B0%D1%80%D0%BA_%D0%BF%D1%80%D0%B8%D1%80%D0%BE%D0%B4%D0%B5.jpg" },
  { place: "Vojvodina", title: "Fruška Gora National Park", author: "Alexkom000", licence: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:2026-06-13_Fru%C5%A1ka_Gora_National_Park_9.jpg" },
];

export default function CreditsPage() {
  return (
    <main className="mx-auto max-w-[760px] px-[clamp(16px,4vw,52px)] py-12">
      <h1 className="display text-[clamp(34px,4.4vw,58px)] tracking-tight">Photo credits</h1>
      <p className="mt-3 text-soft">The place photos come from Wikimedia Commons. Thank you to their authors.</p>
      <ul className="mt-8 grid gap-3">
        {PHOTOS.map((p) => (
          <li key={p.url} className="panel p-4">
            <p className="font-bold">{p.place}</p>
            <p className="text-soft">
              “{p.title}” by {p.author}, {p.licence}.{" "}
              <a href={p.url} className="link" target="_blank" rel="noopener noreferrer">
                Source<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </p>
          </li>
        ))}
      </ul>

      <section aria-labelledby="host-photo-credits" className="mt-12">
        <h2 id="host-photo-credits" className="display text-[26px]">Host photos</h2>
        <p className="mt-3 text-soft">The demo hosts&apos; photos also come from Wikimedia Commons, resized and cropped. The portraits are CC0 stock photos of models, not of the hosts themselves.</p>
        <ul className="mt-6 grid gap-3">
          {HOST_PHOTO_CREDITS.map((p) => (
            <li key={p.file} className="panel p-4">
              <p className="font-bold">{p.host} · {p.subject}</p>
              <p className="text-soft">
                “{p.title}” by {p.author}, {p.licence}.{" "}
                <a href={p.url} className="link" target="_blank" rel="noopener noreferrer">
                  Source<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="category-photo-credits" className="mt-12">
        <h2 id="category-photo-credits" className="display text-[26px]">Interest photos</h2>
        <p className="mt-3 text-soft">The photos behind the interests on the home page are square crops of host photos from Wikimedia Commons.</p>
        <ul className="mt-6 grid gap-3">
          {CATEGORY_PHOTO_CREDITS.map((p) => (
            <li key={p.file} className="panel p-4">
              <p className="font-bold">{p.category} · {p.subject}</p>
              <p className="text-soft">
                “{p.title}” by {p.author}, {p.licence}.{" "}
                <a href={p.url} className="link" target="_blank" rel="noopener noreferrer">
                  Source<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="flag-credits" className="mt-12">
        <h2 id="flag-credits" className="display text-[26px]">Flags</h2>
        <p className="panel mt-6 p-4 text-soft">
          The flags behind the language bubbles come from flag-icons by Panayiotis Lipiridis, MIT licence (copy in
          public/flags/LICENSE).{" "}
          <a href="https://github.com/lipis/flag-icons" className="link" target="_blank" rel="noopener noreferrer">
            Source<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      </section>
    </main>
  );
}
