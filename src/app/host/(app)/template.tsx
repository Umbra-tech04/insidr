import { RouteFade } from "@/components/ui/RouteFade";

// Remounts when the host screen changes (e.g. My tours to My times), so only the screen fades in; the sidebar stays.
// It carries the layout's grid itself, because the screen's parts are now inside this one wrapper.
export default function HostTemplate({ children }: { children: React.ReactNode }) {
  return <RouteFade className="grid min-w-0 gap-5">{children}</RouteFade>;
}
