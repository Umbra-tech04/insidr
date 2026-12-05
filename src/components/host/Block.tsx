/** Small uppercase caption, as on the fact table. */
export const blockTitle = "text-xs font-bold tracking-wide text-soft uppercase";

/** One part of a request card: a line above, a caption, then its content. */
export function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 border-t border-edge pt-4">
      <h3 className={blockTitle}>{title}</h3>
      {children}
    </div>
  );
}
