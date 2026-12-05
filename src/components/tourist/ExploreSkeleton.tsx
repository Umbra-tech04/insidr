import { Skel, SkelScreen } from "@/components/ui/Skeleton";

// Server-safe: the home page's request-time part (search, interests, guide cards) while it loads, laid out with the same
// classes as the real thing so nothing jumps when it arrives. The hero above it is static and never waits.

const pad = "px-[max(16px,4vw)]";
const BUBBLES = [112, 98, 120, 92, 106, 100, 116, 94];

export function ExploreSkeleton() {
  return (
    <SkelScreen label="Finding who is free">
      <div className={`${pad} grid items-center gap-x-10 gap-y-6 pt-5 pb-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]`}>
        <div className="grid max-w-[660px] gap-2.5">
          {/* The search bar: Where, When, People. */}
          <div className="grid grid-cols-1 border-2 border-strong bg-card sm:grid-cols-[minmax(0,1.2fr)_minmax(170px,1fr)_auto]">
            {["w-2/3", "w-3/4", "w-24"].map((w, i) => (
              <div key={i} className="grid gap-1.5 border-t border-line px-4 py-2.5 first:border-t-0 sm:border-t-0 sm:border-l sm:first:border-l-0">
                <Skel className="h-3 w-12 bg-panel" />
                <Skel className={`h-[30px] bg-panel ${w}`} />
              </div>
            ))}
          </div>
          {/* Place chips. */}
          <div className="flex flex-wrap gap-2">
            {["w-28", "w-36", "w-32", "w-24"].map((w, i) => (
              <Skel key={i} className={`h-[34px] ${w}`} />
            ))}
          </div>
          {/* The family-village entry. */}
          <div className="mt-3 grid gap-3 border-2 border-edge bg-panel p-4">
            <Skel className="h-6 w-3/4" />
            <Skel className="h-4 w-11/12" />
          </div>
        </div>
        {/* Interest bubbles. */}
        <div className="flex max-w-[470px] flex-wrap content-center justify-center gap-1 justify-self-center">
          {BUBBLES.map((size, i) => (
            <Skel key={i} className="m-1 rounded-full" style={{ width: size, height: size }} />
          ))}
        </div>
      </div>

      <div className={`${pad} flex flex-wrap items-baseline justify-between gap-3 pb-4`}>
        <Skel className="h-8 w-56" />
        <Skel className="h-5 w-48" />
      </div>
      <div className={`${pad} grid grid-cols-[repeat(auto-fill,minmax(248px,1fr))] gap-[18px]`}>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="relative aspect-[3/4] overflow-hidden bg-card shadow-[0_0_0_1px_var(--edge)]">
            <Skel className="absolute inset-0 bg-panel" />
            <div className="absolute inset-x-[18px] bottom-4 grid gap-2">
              <Skel className="h-7 w-2/3" />
              <Skel className="h-4 w-1/3" />
              <Skel className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </SkelScreen>
  );
}
