import { Skel, SkelScreen } from "@/components/ui/Skeleton";

// A host's page while it loads: the big photo, the article (name, quote, facts, tours) and the booking panel, in the
// page's own grid, so each part lands where its skeleton stood. Also the page's in-page Suspense fallback.
export default function Loading() {
  return (
    <SkelScreen
      label="Loading the host's page"
      className="grid items-start gap-[30px] px-[max(16px,3vw)] pt-[22px] pb-32 lg:grid-cols-[minmax(0,1fr)_364px] lg:pb-20 xl:grid-cols-[minmax(260px,32%)_minmax(0,1fr)_364px]"
    >
      <Skel className="h-[min(60vh,520px)] shadow-[0_0_0_1px_var(--edge)] xl:row-span-2 xl:h-[calc(100vh-110px)]" />

      <div className="grid min-w-0 gap-[18px] lg:row-start-2 xl:col-start-2 xl:row-start-1">
        <Skel className="h-9 w-40" />
        <Skel className="h-5 w-28" />
        <Skel className="h-[clamp(44px,5.6vw,96px)] w-3/4" />
        <Skel className="h-6 w-1/2" />
        <div className="flex gap-2">
          <Skel className="h-7 w-36" />
          <Skel className="h-7 w-28" />
        </div>
        <div className="grid max-w-[28ch] gap-2">
          <Skel className="h-7 w-full" />
          <Skel className="h-7 w-4/5" />
        </div>
        <div className="grid gap-px border border-line bg-line sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="grid gap-1.5 bg-panel px-4 py-3">
              <Skel className="h-3 w-14" />
              <Skel className="h-4 w-3/4" />
            </div>
          ))}
        </div>
        <Skel className="mt-3 h-7 w-72 max-w-full" />
        <div className="grid gap-3">
          {[0, 1].map((i) => (
            <div key={i} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 border border-line bg-card p-[18px]">
              <Skel className="h-6 w-2/3 bg-panel" />
              <Skel className="row-span-2 h-10 w-16 bg-panel" />
              <Skel className="h-4 w-1/2 bg-panel" />
            </div>
          ))}
        </div>
      </div>

      <div className="panel grid gap-4 p-[22px] lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-3">
        <Skel className="h-7 w-4/5" />
        <Skel className="h-5 w-3/5" />
        <div className="flex flex-wrap gap-1.5">
          {[0, 1, 2].map((i) => (
            <Skel key={i} className="h-9 w-24" />
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[0, 1].map((i) => (
            <Skel key={i} className="h-12 w-20" />
          ))}
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid gap-1.5">
            <Skel className="h-3 w-20" />
            <Skel className="h-11 w-full" />
          </div>
        ))}
        <Skel className="h-12 w-full" />
      </div>
    </SkelScreen>
  );
}
