import { Scene } from "@/components/tourist/Scene";
import { Skel, SkelScreen } from "@/components/ui/Skeleton";
import { ROOTS_PROMISE } from "@/lib/ui/roots";

export const pad = "px-[max(16px,4vw)]";

/** The static top of /roots: the place photo and what the page is for. Never waits for data. */
export function RootsHero() {
  return (
    <section className={`relative isolate ${pad} pt-[clamp(40px,8vw,120px)] pb-10`}>
      <Scene photo="sremski-karlovci" />
      <div className="grid max-w-[660px] gap-[18px]">
        <h1 className="display on-scene text-[clamp(38px,5.6vw,80px)] leading-[0.94] tracking-[-0.02em]">Find my family&apos;s village</h1>
        <p className="on-scene max-w-[46ch] text-lg text-fg">
          Tell us where your family came from. Someone who lives nearby can spend an afternoon showing you the place.
        </p>
        <p className="on-scene max-w-[60ch] text-sm text-fg">{ROOTS_PROMISE}</p>
      </div>
    </section>
  );
}

/** The form (place, languages, when, people, the button) while the places with locals are read. */
export function RootsSkeleton() {
  return (
    <SkelScreen label="Finding who lives nearby" className={`${pad} grid max-w-[760px] gap-5 pt-6 pb-10`}>
      <Skel className="h-8 w-72 max-w-full" />
      <div className="grid gap-1.5">
        <Skel className="h-3 w-28" />
        <Skel className="h-12 w-full" />
        <Skel className="h-4 w-4/5" />
      </div>
      <div className="grid gap-1.5">
        <Skel className="h-3 w-36" />
        <div className="flex flex-wrap gap-1.5">
          {["w-24", "w-20", "w-28", "w-24", "w-20"].map((w, i) => (
            <Skel key={i} className={`h-[38px] ${w}`} />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-5">
        <div className="grid min-w-[220px] flex-1 gap-1.5">
          <Skel className="h-3 w-28" />
          <Skel className="h-12 w-full" />
        </div>
        <div className="grid gap-1.5">
          <Skel className="h-3 w-14" />
          <Skel className="h-8 w-32" />
        </div>
      </div>
      <Skel className="h-12 w-48" />
    </SkelScreen>
  );
}
