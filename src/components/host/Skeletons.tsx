// Server-safe (no hooks): the host screens' loading shapes, used by each route's loading.tsx and by the page's own
// Suspense fallback, so the first paint and a later navigation show the same skeleton. Each one reuses the real
// screen's layout classes (panels, rows, grids) so the swap to the real content does not jump.
import { Skel, SkelPart, SkelScreen } from "@/components/ui/Skeleton";

const SCREEN = "grid gap-5";

/** The one-line lead under a page title, when its words come from data. */
export function LeadSkel() {
  return <Skel className="-mt-2 h-6 w-full max-w-[52ch]" />;
}

function Button({ className = "w-36" }: { className?: string }) {
  return <Skel className={`h-12 ${className}`} />;
}

function Field({ tall = false }: { tall?: boolean }) {
  return (
    <div className="grid gap-2">
      <Skel className="h-3.5 w-28" />
      <Skel className={tall ? "h-[120px]" : "h-12"} />
    </div>
  );
}

/** The host sidebar: photo, name, six menu rows and the two small buttons. */
export function SidebarSkeleton() {
  return (
    // A SkelPart: it loads beside the screen's own skeleton, which is the one status that gets announced.
    <SkelPart className="panel grid min-w-0 gap-4 p-4 md:sticky md:top-24">
      <div className="flex items-center gap-3 md:grid">
        <Skel className="aspect-square w-16 md:aspect-[4/3] md:w-full" />
        <Skel className="h-8 w-2/3" />
      </div>
      <div className="-mx-4 flex gap-1 overflow-hidden px-4 md:mx-0 md:grid md:px-0">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skel key={i} className="h-12 w-28 shrink-0 md:w-full" />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Skel className="h-9 w-44" />
        <Skel className="h-9 w-20" />
      </div>
    </SkelPart>
  );
}

/** Requests: a lead, then a panel per time with a request card in it. */
export function RequestsSkeleton() {
  return (
    <SkelScreen label="Loading requests" className={SCREEN}>
      <LeadSkel />
      {[0, 1].map((i) => (
        <div key={i} className="panel">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-5 py-3.5">
            <Skel className="h-10 w-24" />
            <div className="grid min-w-[150px] flex-1 gap-1.5">
              <Skel className="h-4 w-32" />
              <Skel className="h-3.5 w-48" />
            </div>
            <Skel className="h-7 w-24" />
          </div>
          <div className="grid gap-5 px-5 py-6">
            <div className="flex items-center gap-3.5">
              <Skel className="size-11" />
              <div className="grid gap-1.5">
                <Skel className="h-6 w-40" />
                <Skel className="h-4 w-20" />
              </div>
            </div>
            <div className="grid gap-2 border-t border-edge pt-4">
              <Skel className="h-3 w-24" />
              <Skel className="h-16 w-full" />
            </div>
            <div className="flex flex-wrap gap-3 border-t border-edge pt-4">
              <Button className="w-28" />
              <Button className="w-48" />
              <Button className="w-28" />
            </div>
          </div>
        </div>
      ))}
    </SkelScreen>
  );
}

/** Agreed tours: a lead, a day panel with two tours, then the past tours panel. */
export function AgreedSkeleton() {
  return (
    <SkelScreen label="Loading agreed tours" className={SCREEN}>
      <LeadSkel />
      <div className="panel">
        <div className="border-b border-line px-5 py-3.5">
          <Skel className="h-6 w-40" />
        </div>
        {[0, 1].map((i) => (
          <div key={i} className="grid gap-4 border-b border-edge px-5 py-[18px] last:border-b-0">
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
              <div className="grid gap-1.5">
                <Skel className="h-9 w-40" />
                <Skel className="h-4 w-48" />
              </div>
              <Skel className="h-9 w-20" />
            </div>
            <Skel className="h-[120px] w-full" />
            <div className="flex items-center gap-3.5">
              <Skel className="size-11" />
              <div className="grid gap-1.5">
                <Skel className="h-5 w-36" />
                <Skel className="h-4 w-20" />
              </div>
            </div>
            <div className="flex flex-wrap gap-3 border-t border-dashed border-line pt-4">
              <Button className="w-32" />
              <Button className="w-32" />
            </div>
          </div>
        ))}
      </div>
      <div className="panel">
        <div className="border-b border-line px-5 py-3.5">
          <Skel className="h-6 w-28" />
        </div>
        <div className="grid gap-1.5 px-5 py-4">
          <Skel className="h-5 w-2/3" />
          <Skel className="h-4 w-1/2" />
        </div>
      </div>
    </SkelScreen>
  );
}

/** My tours: the New tour button, then a row per tour. */
export function ToursSkeleton() {
  return (
    <SkelScreen label="Loading your tours" className={SCREEN}>
      <div>
        <Button className="w-32" />
      </div>
      <div className="grid gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="panel flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4">
            <div className="grid min-w-0 flex-1 gap-1.5">
              <Skel className="h-6 w-1/2" />
              <Skel className="h-4 w-2/3" />
            </div>
            <Skel className="h-8 w-14" />
          </div>
        ))}
      </div>
    </SkelScreen>
  );
}

/** New tour: the three form panels and the save button. */
export function NewTourSkeleton() {
  return (
    <SkelScreen label="Loading the form" className={SCREEN}>
      <div className="panel grid gap-4 p-5">
        <Field />
        <Field tall />
        <Field />
      </div>
      <div className="panel grid gap-4 p-5 sm:grid-cols-2">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Field key={i} />
        ))}
      </div>
      <div className="panel grid gap-3 p-5">
        <Skel className="h-6 w-20" />
        <Skel className="h-[360px] w-full" />
      </div>
      <div>
        <Button className="w-32" />
      </div>
    </SkelScreen>
  );
}

/** One tour: its title and facts, the buttons, the meeting point, the route and the times. */
export function TourSkeleton() {
  return (
    <SkelScreen label="Loading the tour" className={SCREEN}>
      <Skel className="h-[clamp(40px,5vw,64px)] w-2/3" />
      <LeadSkel />
      <div className="flex flex-wrap gap-3">
        <Button className="w-36" />
        <Button className="w-44" />
        <Button className="w-28" />
      </div>
      <div className="panel grid gap-4 p-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="grid content-start gap-2">
          <Skel className="h-3 w-24" />
          <Skel className="h-6 w-3/4" />
          <Skel className="h-4 w-1/2" />
        </div>
        <Skel className="h-[200px]" />
      </div>
      <div className="panel grid gap-4 p-5">
        <Skel className="h-6 w-20" />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Skel className="h-[360px]" />
          <div className="grid content-start gap-2">
            {[0, 1, 2].map((i) => (
              <Skel key={i} className="h-12" />
            ))}
          </div>
        </div>
      </div>
      <div className="grid gap-3">
        <Skel className="h-6 w-48" />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="panel grid content-start gap-2 p-4">
              <Skel className="h-5 w-2/3" />
              <Skel className="h-8 w-1/2" />
              <Skel className="h-4 w-1/3" />
            </div>
          ))}
        </div>
      </div>
    </SkelScreen>
  );
}

/** My times: the Add a time form, then the seven day columns. */
export function TimesSkeleton() {
  return (
    <SkelScreen label="Loading your times" className={SCREEN}>
      <div className="panel grid gap-4 p-5">
        <Skel className="h-6 w-32" />
        <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <Field />
          <Field />
          <Field />
        </div>
        <Button className="w-32" />
      </div>
      <div className="grid gap-3">
        <Skel className="h-6 w-40" />
        <div className="grid auto-cols-[minmax(200px,1fr)] grid-flow-col gap-3 overflow-hidden pb-2">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="panel grid content-start gap-2 p-2.5">
              <div className="flex items-center justify-between gap-2 px-1 pb-1">
                <Skel className="h-5 w-24" />
                <Skel className="h-8 w-14" />
              </div>
              <Skel className={i % 3 === 0 ? "h-28" : "h-14"} />
            </div>
          ))}
        </div>
      </div>
    </SkelScreen>
  );
}

/** My page: the preview link, then the long profile form. */
export function ProfileSkeleton() {
  return (
    <SkelScreen label="Loading your page" className={SCREEN}>
      <Button className="w-60" />
      <div className="panel grid gap-4 p-5">
        <Field />
        <Field tall />
        <Field tall />
        <Field tall />
        <div className="grid gap-2">
          <Skel className="h-3.5 w-40" />
          <div className="flex flex-wrap gap-2.5">
            {[0, 1, 2].map((i) => (
              <Skel key={i} className="size-[96px] rounded-full" />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skel key={i} className="aspect-[4/3]" />
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          <Button className="w-36" />
          <Button className="w-64" />
        </div>
      </div>
    </SkelScreen>
  );
}

/** Settings: your plan, the two plans side by side, then the account panel. */
export function SettingsSkeleton() {
  return (
    <SkelScreen label="Loading your settings" className={SCREEN}>
      <div className="panel grid gap-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid gap-1.5">
            <Skel className="h-3 w-20" />
            <Skel className="h-9 w-36" />
          </div>
          <Skel className="h-7 w-40" />
        </div>
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div className="grid content-start gap-2">
            <Skel className="h-3 w-24" />
            <Skel className="h-11 w-24" />
          </div>
          <div className="grid content-start gap-3">
            <Skel className="h-8" />
            <Skel className="h-8" />
          </div>
        </div>
        <div className="border-t border-edge pt-4">
          <Button className="w-40" />
        </div>
      </div>
      <div className="grid gap-3">
        <Skel className="h-6 w-36" />
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="panel grid content-start gap-3 p-5">
              <Skel className="h-6 w-24" />
              <Skel className="h-9 w-28" />
              <Skel className="h-4 w-2/3" />
              <Skel className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </SkelScreen>
  );
}

/** Settings, the account panel: three rows and two links. */
export function AccountSkeleton() {
  return (
    // A SkelPart: it always loads together with SettingsSkeleton, which carries the announced status.
    <SkelPart className="panel grid gap-4 p-5">
      <Skel className="h-6 w-36" />
      <div className="grid border border-line">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex justify-between gap-4 border-b border-line px-4 py-3 last:border-b-0">
            <Skel className="h-4 w-16" />
            <Skel className="h-5 w-40" />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Button className="w-36" />
        <Button className="w-44" />
      </div>
    </SkelPart>
  );
}

/** Verification: a row per place with its status, then the upload form. */
export function VerifySkeleton() {
  return (
    <SkelScreen label="Loading verification" className={SCREEN}>
      <div className="panel">
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-5 py-3.5">
          <Skel className="h-5 w-32" />
          <Skel className="h-5 w-40" />
        </div>
      </div>
      <div className="panel grid gap-4 p-5">
        <Skel className="h-6 w-40" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field />
          <Field />
        </div>
        <div>
          <Button className="w-40" />
        </div>
      </div>
    </SkelScreen>
  );
}
