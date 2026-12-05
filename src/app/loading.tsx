// Suspense boundary for every page: with cacheComponents, request-time data must render inside one.
export default function Loading() {
  return <p className="p-8 text-mute">Loading…</p>;
}
