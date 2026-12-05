import { RouteFade } from "@/components/ui/RouteFade";

// Remounts when the first URL segment changes, which is the cue for the fade (never on the first page load).
export default function Template({ children }: { children: React.ReactNode }) {
  return <RouteFade>{children}</RouteFade>;
}
