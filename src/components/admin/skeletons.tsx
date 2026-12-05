// Server-safe skeletons for the admin screens, shaped by the same layout pieces as the real pages
// (PageHead, Table, panels), so the swap to real content does not jump. Used by each loading.tsx and
// as the first-read Suspense fallback inside each page.
import { Skel, SkelScreen } from "@/components/ui/Skeleton";
import { PageHead, Table } from "./ui";

/** The header with its real title and a placeholder for the summary line on the right. */
function HeadSkel({ title, aside = "w-48" }: { title: string; aside?: string }) {
  return (
    <PageHead title={title}>
      <Skel className={`h-5 ${aside}`} />
    </PageHead>
  );
}

/** A table with the real column heads and placeholder cells; `widths` sets each column's placeholder width. */
function TableSkel({ label, head, widths, rows = 6 }: { label: string; head: string[]; widths: string[]; rows?: number }) {
  return (
    <div aria-hidden="true">
      <Table label={label} head={head}>
        {Array.from({ length: rows }, (_, r) => (
          <tr key={r}>
            {widths.map((w, c) => (
              <td key={c}>
                <Skel className={`h-4 ${w}`} />
              </td>
            ))}
          </tr>
        ))}
      </Table>
    </div>
  );
}

const SCREEN = "grid min-w-0 content-start gap-5";

/** The numbers and the recent decisions of the overview, without the header (the page renders that itself). */
export function OverviewBodySkel() {
  return (
    <SkelScreen label="Loading the overview" className={SCREEN}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="panel grid content-start gap-2 p-4">
            <Skel className="h-10 w-14" />
            <Skel className="h-4 w-3/4" />
            <Skel className="h-3 w-1/2" />
          </div>
        ))}
      </div>
      <div className="grid gap-3">
        <h2 className="text-lg font-extrabold">Recent decisions</h2>
        <TableSkel
          label="The last 10 decided verifications"
          head={["Host", "Area", "Decision", "By", "AI confidence", "Sent"]}
          widths={["w-28", "w-24", "w-20", "w-12", "w-10", "w-24"]}
          rows={5}
        />
      </div>
    </SkelScreen>
  );
}

export function OverviewSkel() {
  return (
    <div className={SCREEN}>
      <PageHead title="Overview">
        <Skel className="h-9 w-36" />
      </PageHead>
      <OverviewBodySkel />
    </div>
  );
}

export function VerificationsSkel() {
  return (
    <SkelScreen label="Loading the verifications" className={SCREEN}>
      <HeadSkel title="Verifications" aside="w-52" />
      <TableSkel
        label="Documents waiting for a decision"
        head={["Host", "Area", "Sent", "AI suggestion", "Confidence", "Actions"]}
        widths={["w-28", "w-24", "w-32", "w-36", "w-24", "w-16"]}
        rows={4}
      />
    </SkelScreen>
  );
}

export function HostsSkel() {
  return (
    <SkelScreen label="Loading the hosts" className={SCREEN}>
      <HeadSkel title="Hosts" aside="w-40" />
      <TableSkel
        label="All hosts"
        head={["Name", "Areas", "Languages", "Verified", "Plan active until", "Joined", "Missed tours"]}
        widths={["w-28", "w-32", "w-24", "w-16", "w-24", "w-24", "w-6"]}
      />
    </SkelScreen>
  );
}

export function BookingsSkel() {
  return (
    <SkelScreen label="Loading the bookings" className={SCREEN}>
      <HeadSkel title="Bookings" aside="w-36" />
      <TableSkel
        label="Bookings"
        head={["Date", "Program", "Host", "Party size", "Status", "No-show"]}
        widths={["w-32", "w-40", "w-24", "w-16", "w-20", "w-10"]}
        rows={8}
      />
    </SkelScreen>
  );
}

export function CategoriesSkel() {
  return (
    <SkelScreen label="Loading the categories" className={SCREEN}>
      <HeadSkel title="Categories" aside="w-72 max-w-full" />
      <section className="panel grid gap-3 p-5" aria-hidden="true">
        <h2 className="text-lg font-extrabold">Add a category</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="grid gap-2">
              <Skel className="h-3.5 w-24" />
              <Skel className="h-11 w-full" />
            </div>
          ))}
        </div>
        <Skel className="h-11 w-40" />
      </section>
      <div aria-hidden="true">
        <Table label="All categories" head={["Photo", "Name", "Slug", "Tours using it", "Actions"]}>
          {[0, 1, 2, 3, 4].map((r) => (
            <tr key={r}>
              <td>
                <Skel className="aspect-[4/3] w-12" />
              </td>
              <td>
                <Skel className="h-4 w-28" />
              </td>
              <td>
                <Skel className="h-4 w-24" />
              </td>
              <td>
                <Skel className="h-4 w-16" />
              </td>
              <td>
                <Skel className="h-8 w-14" />
              </td>
            </tr>
          ))}
        </Table>
      </div>
    </SkelScreen>
  );
}

/** The panel sidebar while the admin check and the pending count load: title, five menu rows, log out. */
export function SidebarSkel() {
  return (
    <aside
      className="grid gap-3 border-b border-line bg-panel p-4 md:sticky md:top-16 md:h-[calc(100dvh-4rem)] md:grid-rows-[auto_1fr_auto] md:border-r md:border-b-0"
      // Hidden from assistive tech: the screen's own skeleton is the one loading status that gets announced.
      aria-hidden="true"
    >
      <strong className="display text-xl">
        insidRS <span className="text-acc">Admin</span>
      </strong>
      <div className="-mx-4 flex gap-1 overflow-hidden px-4 md:mx-0 md:grid md:px-0" aria-hidden="true">
        {["w-20", "w-24", "w-14", "w-20", "w-24"].map((w, i) => (
          <div key={i} className="flex shrink-0 items-center px-3.5 py-3">
            <Skel className={`h-4 ${w}`} />
          </div>
        ))}
      </div>
      <Skel className="h-9 w-24 md:w-full" />
    </aside>
  );
}
