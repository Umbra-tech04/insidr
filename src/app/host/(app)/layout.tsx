import { Suspense } from "react";
import Link from "next/link";
import { HostNav } from "@/components/host/HostNav";
import { SidebarSkeleton } from "@/components/host/Skeletons";
import { Initial } from "@/components/host/Initial";
import { LinkPending } from "@/components/ui/LinkPending";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { getDashboard } from "@/lib/ui/hostData";
import { logOut } from "./actions";

export default function HostLayout({ children }: LayoutProps<"/host">) {
  return (
    <div className="plain mx-auto grid max-w-[1180px] items-start gap-5 px-4 pb-24 pt-6 md:grid-cols-[250px_minmax(0,1fr)] md:gap-10 md:px-[4vw] md:pt-8">
      <Suspense fallback={<SidebarSkeleton />}>
        <Sidebar />
      </Suspense>
      <main className="grid min-w-0 gap-5">{children}</main>
    </div>
  );
}

async function Sidebar() {
  const d = await getDashboard();
  const { host } = d;
  const times = d.programs.reduce((n, p) => n + p.upcomingSlots.length, 0);
  const firstProgram = d.programs[0];
  return (
    <aside className="panel grid min-w-0 gap-4 p-4 md:sticky md:top-24">
      <div className="flex items-center gap-3 md:grid">
        {host.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- host photos are arbitrary external URLs
          <img src={host.photoUrl} alt="" className="aspect-square w-16 object-cover md:aspect-[4/3] md:w-full" />
        ) : (
          <Initial name={host.name} size={64} />
        )}
        <strong className="display text-2xl md:text-[32px]">{host.name}</strong>
      </div>
      <HostNav
        items={[
          { href: "/host", label: "Requests", count: d.requests.filter((r) => r.status === "REQUESTED").length },
          { href: "/host/agreed", label: "Agreed tours", count: d.agreements.length },
          { href: "/host/times", label: "My times", count: times },
          { href: "/host/tours", label: "My tours", count: d.programs.length },
          { href: "/host/profile", label: "My page" },
          { href: "/host/settings", label: "Settings" },
        ]}
      />
      <div className="flex flex-wrap gap-2">
        {firstProgram && (
          <Link className="btn-line px-3.5 py-2 text-sm" href={`/programs/${firstProgram.id}`}>
            See my page as a visitor
            <LinkPending variant="spinner" />
          </Link>
        )}
        <form action={logOut}>
          <SubmitButton className="btn-line px-3.5 py-2 text-sm" busyLabel="Logging out…">
            Log out
          </SubmitButton>
        </form>
      </div>
    </aside>
  );
}
