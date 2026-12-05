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

