import { HostTitle } from "@/components/host/HostTitle";
import { AccountSkeleton, LeadSkel, SettingsSkeleton } from "@/components/host/Skeletons";

// Shown at once on navigation while the screen's data loads: the real title, then the screen's own shape.
export default function Loading() {
  return (
    <>
      <HostTitle>Settings</HostTitle>
      <LeadSkel />
      <SettingsSkeleton />
      <AccountSkeleton />
    </>
  );
}
