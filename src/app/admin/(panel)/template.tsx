import { RouteFade } from "@/components/ui/RouteFade";

// Remounts when the admin screen changes (not on a search-param change such as ?id= or ?edit=), and fades
// only the screen beside the sidebar. It also carries the screen's grid, so loading.tsx and the page line up.
export default function AdminTemplate({ children }: { children: React.ReactNode }) {
  return <RouteFade className="grid min-w-0 content-start gap-5">{children}</RouteFade>;
}
