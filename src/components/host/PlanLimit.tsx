import Link from "next/link";

export function PlanLimit({ max }: { max: number }) {
  return (
    <p className="panel p-5">
      Your Standard plan covers {max} tours. Upgrade to Pro for unlimited tours.{" "}
      <Link className="link" href="/host/plan">
        See plans
      </Link>
    </p>
  );
}
