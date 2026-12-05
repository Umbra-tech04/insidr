import { TourSkeleton } from "@/components/host/Skeletons";

// Shown at once on navigation while the tour loads: its title, facts, route and times as blocks.
export default function Loading() {
  return <TourSkeleton />;
}
