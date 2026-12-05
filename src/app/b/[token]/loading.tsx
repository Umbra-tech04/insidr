import { BookingSkeleton } from "./BookingSkeleton";

// Shown while the booking page's shell is on its way; the page itself shows the same skeleton while the booking is read.
export default function Loading() {
  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-4 pt-8 pb-20">
      <BookingSkeleton />
    </main>
  );
}
