import Image from "next/image";

// Credits for these photos are on /credits, linked from the footer.
export type ScenePhoto = "novi-sad" | "sremski-karlovci" | "fruska-gora" | "vojvodina";

/** The place's photo behind a hero. Put it first inside a `relative isolate` block. */
export function Scene({ photo }: { photo: ScenePhoto }) {
  return (
    <div className="scene">
      <Image src={`/places/${photo}.jpg`} alt="" fill priority sizes="100vw" />
    </div>
  );
}
