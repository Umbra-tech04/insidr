/** The admin page header: title on the left, actions on the right. */
export function PageHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
      <h1 className="display text-[clamp(28px,3vw,40px)] leading-tight">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

const TONES = {
  ok: "border-ok text-ok",
  bad: "border-bad text-bad",
  acc: "border-acc bg-acc text-on",
  amber: "border-amber text-amber",
  mute: "border-line text-soft",
} as const;
export type Tone = keyof typeof TONES;

/** A small pill label. */
export function Badge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${TONES[tone]}`}>
      {children}
    </span>
  );
}

/** A plain data table: header row on the card colour, thin lines between rows, hover on a row. Scrolls sideways when narrow. */
export function Table({ label, head, children }: { label: string; head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto border border-line bg-panel">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">{label}</caption>
        <thead className="bg-card">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-3 py-2.5 text-xs font-bold tracking-wide whitespace-nowrap text-soft uppercase">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-t [&>tr]:border-line [&>tr:hover]:bg-card [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-middle">
          {children}
        </tbody>
      </table>
    </div>
  );
}

/** One row, or a line saying there is nothing, spanning the whole table. */
export function EmptyRow({ span, children }: { span: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={span} className="text-soft">
        {children}
      </td>
    </tr>
  );
}
