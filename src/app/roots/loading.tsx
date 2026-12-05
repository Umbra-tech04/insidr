import { RootsHero, RootsSkeleton } from "./RootsSkeleton";

// The hero is static, so it shows for real at once; only the form below is a skeleton.
export default function Loading() {
  return (
    <main className="overflow-x-clip pb-24">
      <RootsHero />
      <RootsSkeleton />
    </main>
  );
}
