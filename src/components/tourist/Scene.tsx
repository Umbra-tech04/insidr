import Image from "next/image";

// Data from public/places/CREDITS.md; the credit line is required by the licences.
const PHOTOS = {
  "novi-sad": { author: "BojanPavlukovic", licence: "CC BY-SA 4.0" },
  "sremski-karlovci": { author: "Redondoli", licence: "CC BY-SA 3.0" },
  "fruska-gora": { author: "Lukder", licence: "CC BY-SA 4.0" },
  vojvodina: { author: "Alexkom000", licence: "CC BY 4.0" },
};
export type ScenePhoto = keyof typeof PHOTOS;

/** The place's photo behind a hero, with its credit at the bottom right. Put it first inside a `relative isolate` block. */
export function Scene({ photo }: { photo: ScenePhoto }) {
  const { author, licence } = PHOTOS[photo];
  return (
    <>
      <div className="scene">
        <Image src={`/places/${photo}.jpg`} alt="" fill priority sizes="100vw" />
      </div>
      <p className="scene-credit absolute right-[max(16px,4vw)] bottom-1.5 left-[max(16px,4vw)] text-right">
        Photo: {author}, {licence}, Wikimedia Commons
      </p>
    </>
  );
}
