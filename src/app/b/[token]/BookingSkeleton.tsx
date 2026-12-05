import { Skel, SkelScreen } from "@/components/ui/Skeleton";

/**
 * The booking page while it loads, in its own layout: the host header, the steps, where things stand, the facts.
 * Used as the page's in-page Suspense fallback (inside its <main>) and by loading.tsx (which adds the <main>).
 */
export function BookingSkeleton() {
  return (
    <SkelScreen label="Loading your booking" className="grid gap-6">
      <div className="panel flex items-center gap-4 p-4">
        <Skel className="size-20 flex-none" />
        <div className="grid min-w-0 flex-1 gap-1.5">
          <Skel className="h-8 w-1/2" />
          <Skel className="h-5 w-2/3" />
          <Skel className="h-4 w-1/3" />
          <Skel className="mt-1 h-9 w-28" />
        </div>
      </div>
      <div className="grid auto-cols-fr grid-flow-col gap-1">
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid gap-2 border-t-4 border-line pt-2">
            <Skel className="h-4 w-20" />
          </div>
        ))}
      </div>
      <div className="grid gap-4">
        <Skel className="h-9 w-3/4" />
        <Skel className="h-5 w-1/2" />
        <div className="panel grid gap-px sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="grid gap-1.5 px-4 py-3">
              <Skel className="h-3 w-16" />
              <Skel className="h-5 w-3/4" />
            </div>
          ))}
        </div>
        <Skel className="h-11 w-36" />
      </div>
    </SkelScreen>
  );
}
