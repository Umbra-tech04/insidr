import { io } from "next/cache";
import { Suspense } from "react";
import { SidebarSkel } from "@/components/admin/skeletons";
import { HostNav } from "@/components/host/HostNav";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { requireAdmin } from "@/lib/services/auth";
import { pendingCount } from "@/lib/ui/adminData";
import { logOutAdmin } from "../actions";

/** The admin panel: a framed sidebar (a top bar on phones) and the page beside it. Every page also checks the admin itself. */
export default function AdminPanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="plain grid items-start md:grid-cols-[220px_minmax(0,1fr)]">
      <Suspense fallback={<SidebarSkel />}>
        <Sidebar />
      </Suspense>
      {/* The screen's own grid (the gap between header, tables and panels) is on the template's fade wrapper. */}
      <main className="grid min-w-0 content-start px-4 pt-6 pb-16 md:px-8">{children}</main>
    </div>
  );
}

async function Sidebar() {
  await io(); // requireAdmin reads the clock
  await requireAdmin();
  const pending = await pendingCount();
  return (
    <aside className="grid gap-3 border-b border-line bg-panel p-4 md:sticky md:top-16 md:h-[calc(100dvh-4rem)] md:grid-rows-[auto_1fr_auto] md:border-r md:border-b-0">
      <strong className="display text-xl">
        insidRS <span className="text-acc">Admin</span>
      </strong>
      {/* A wrapper, so the menu keeps its natural height in the stretching middle row. */}
      <div>
        <HostNav
          label="Admin"
          items={[
            { href: "/admin", label: "Overview" },
            {
              href: "/admin/verifications",
              label: "Verifications",
              count: pending,
            },
            { href: "/admin/hosts", label: "Hosts" },
            { href: "/admin/bookings", label: "Bookings" },
            { href: "/admin/categories", label: "Categories" },
          ]}
        />
      </div>
      {/* Logging out leaves the panel, so the button only shows that it is working. */}
      <form action={logOutAdmin}>
        <SubmitButton className="btn-line px-3.5 py-2 text-sm md:w-full" busyLabel="Logging out…">
          Log out
        </SubmitButton>
      </form>
    </aside>
  );
}
