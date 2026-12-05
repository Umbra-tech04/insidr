import { Skel, SkelScreen } from "@/components/ui/Skeleton";

// Suspense boundary for every page: with cacheComponents, request-time data must render inside one.
// A neutral, content-shaped placeholder (a heading and a few cards) for routes without a skeleton of their own;
// it also shows inside the host and admin layouts, so it sizes itself to whatever column it lands in.
export default function Loading() {
  return (
    <SkelScreen className="mx-auto grid w-full max-w-3xl content-start gap-6 px-4 pt-8 pb-20">
      <div className="grid gap-3">
        <Skel className="h-3 w-24" />
        <Skel className="h-10 w-2/3" />
        <Skel className="h-4 w-1/2" />
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="panel grid gap-3 p-5">
          <Skel className="h-5 w-1/3" />
          <Skel className="h-4 w-11/12" />
          <Skel className="h-4 w-3/5" />
        </div>
      ))}
    </SkelScreen>
  );
}
