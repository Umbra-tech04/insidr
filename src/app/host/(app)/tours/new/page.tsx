import type { Metadata } from "next";
import { Suspense } from "react";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { NewTourForm } from "@/components/host/NewTourForm";
import { PlanLimit } from "@/components/host/PlanLimit";
import { NewTourSkeleton } from "@/components/host/Skeletons";
import { listCategories } from "@/lib/services/categories";
import { getDashboard } from "@/lib/ui/hostData";

export const metadata: Metadata = { title: "New tour" };

const CENTERS: Record<string, [number, number]> = {
  "novi-sad": [45.2671, 19.8335],
  "fruska-gora-villages": [45.2025, 19.9339],
};

export default function NewTourPage() {
  return (
    <>
      <HostTitle>New tour</HostTitle>
      <Lead>Say what you do with your guests, then draw the route you walk. Guests never see the route.</Lead>
      <Suspense fallback={<NewTourSkeleton />}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  const d = await getDashboard();
  const { used, max } = d.limits.programs;
  if (max !== null && used >= max) return <PlanLimit max={max} />;
  if (d.locations.length === 0) return <p className="panel p-5">You need a place before you can add a tour.</p>;
  const places = d.locations.map(({ location }) => ({
    id: location.id,
    name: location.name,
    center: CENTERS[location.slug] ?? CENTERS["novi-sad"],
  }));
  // Read on every visit, so a category the admin just added can be picked right away.
  const categories = await listCategories();
  return <NewTourForm places={places} categories={categories} />;
}

