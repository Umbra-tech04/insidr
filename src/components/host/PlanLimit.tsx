import Link from "next/link";

export function PlanLimit({ max }: { max: number }) {
  return (
    <div className="panel grid justify-items-start gap-3 p-5">
      <p>Your Standard plan covers {max} tours. Upgrade to Pro for unlimited tours.</p>
      <Link className="btn-line" href="/host/settings">
        See plans
      </Link>
    </div>
  );
}
