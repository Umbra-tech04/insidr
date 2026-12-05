import Link from "next/link";
import { LinkPending } from "@/components/ui/LinkPending";

export function PlanLimit({ max }: { max: number }) {
  return (
    <div className="panel grid justify-items-start gap-3 p-5">
      <p>Your Standard plan covers {max} tours. Upgrade to Pro for unlimited tours.</p>
      <Link className="btn-line" href="/host/settings">
        See plans
        <LinkPending variant="spinner" />
      </Link>
    </div>
  );
}
