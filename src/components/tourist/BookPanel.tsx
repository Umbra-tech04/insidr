"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { requestBooking, type RequestState } from "@/app/programs/[id]/actions";
import { dayKey, dayLabel, priceModeLabel, timeLabel, totalPrice } from "@/lib/ui/format";
import { ROOTS_LANGUAGES, ROOTS_PROMISE, type RootsLang } from "@/lib/ui/roots";
import { andList } from "./languages";
import type { GroupType, PriceMode, SlotView } from "@/lib/views";

type Props = {
  firstName: string;
  slots: SlotView[];
  groupType: GroupType;
  maxGuests: number;
  priceEur: number;
  priceMode: PriceMode;
  /** From the search: preselected day and group size. */
  date?: string;
  people: number;
  /** Family-roots mode: the visitor asks about a place; the price is agreed in the host's reply. Given: the mode starts on. */
  roots?: { place: string; languages: RootsLang[] };
};

const EMPTY: RequestState = {
  error: null,
  fields: { name: "", email: "", phone: "", message: "", story: "" },
};

/** Pick a time and group size, leave your details, send the request. Only public tour data comes in here. */
export function BookPanel(p: Props) {
  const days = [...new Set(p.slots.map((s) => dayKey(s.startsAt)))];
  const [day, setDay] = useState(p.date && days.includes(p.date) ? p.date : days[0]);
  const dayslots = p.slots.filter((s) => dayKey(s.startsAt) === day);
  const [slotId, setSlotId] = useState<string | undefined>((dayslots.find((s) => s.spotsLeft >= p.people) ?? dayslots[0])?.id);
  const slot = p.slots.find((s) => s.id === slotId);
  const max = Math.max(1, Math.min(p.maxGuests, slot?.spotsLeft ?? p.maxGuests));
  const [want, setWant] = useState(p.people);
  const guests = Math.min(Math.max(1, want), max);
  const [state, action, pending] = useActionState(requestBooking, EMPTY);
  const f = state.fields;
  // Any tour can turn into a family-roots visit: the guest names the village and tells the story instead of a plain message.
  const [rootsOn, setRootsOn] = useState(p.roots !== undefined);
  const [place, setPlace] = useState(p.roots?.place ?? "");
  const [langs, setLangs] = useState<RootsLang[]>(p.roots?.languages ?? []);

  if (!p.slots.length)
    return (
      <div className="grid justify-items-start gap-3">
        <p className="text-soft">{p.firstName} has no free times right now.</p>
        <Link href="/" className="btn-line">
          Find another local
        </Link>
      </div>
    );

  const pickDay = (d: string) => {
    setDay(d);
    const times = p.slots.filter((s) => dayKey(s.startsAt) === d);
    setSlotId((times.find((s) => s.spotsLeft >= want) ?? times[0])?.id);
  };
  const tile = "border px-3 py-2 text-left text-sm font-bold";
  const on = "border-amber bg-amber text-onamber";
  const off = "border-line bg-card hover:border-fg";

  return (
    <form action={action} className="grid gap-4">
      {state.error && (
        <p className="note-bad" role="alert">
          {state.error}
        </p>
      )}
      <button
        type="button"
        aria-pressed={rootsOn}
        onClick={() => setRootsOn(!rootsOn)}
        className={`${tile} ${rootsOn ? on : off}`}
      >
        I&apos;m here for my family&apos;s roots
        <small className="block text-xs font-semibold opacity-80">
          {rootsOn ? "On: tell us the village and your story below" : `Ask ${p.firstName} to show you the place your family came from`}
        </small>
      </button>
      <fieldset className="grid gap-2">
        <legend className="label">{rootsOn ? `A time ${p.firstName} is free` : "When"}</legend>
        <div className="flex flex-wrap gap-1.5">
          {days.map((d) => (
            <button key={d} type="button" aria-pressed={d === day} className={`${tile} ${d === day ? on : off}`} onClick={() => pickDay(d)}>
              {dayLabel(`${d}T12:00:00Z`)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {dayslots.map((s) => (
            <label
              key={s.id}
              className={`${tile} cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-amber ${s.id === slotId ? on : off}`}
            >
              <input
                type="radio"
                name="slotId"
                value={s.id}
                checked={s.id === slotId}
                onChange={() => setSlotId(s.id)}
                className="sr-only"
              />
              {timeLabel(s.startsAt)}
              <small className="block text-xs font-semibold opacity-80">
                {p.groupType === "PRIVATE" ? "Private" : `${s.spotsLeft} ${s.spotsLeft === 1 ? "place" : "places"} left`}
              </small>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="label" id="guests-l">
            People
          </span>
          <div className="flex items-center gap-1 border border-line bg-card p-1" role="group" aria-labelledby="guests-l">
            <StepButton label="Fewer people" disabled={guests <= 1} onClick={() => setWant(guests - 1)} sign="−" />
            <output className="display w-10 text-center text-[21px]" aria-live="polite">
              {guests}
            </output>
            <StepButton label="More people" disabled={guests >= max} onClick={() => setWant(guests + 1)} sign="+" />
          </div>
          <input type="hidden" name="guests" value={guests} />
          {guests >= max && (
            <p className="mt-1 text-[13px] text-soft">
              {slot && slot.spotsLeft < p.maxGuests
                ? `${max} ${max === 1 ? "place" : "places"} left at this time`
                : `Up to ${max} ${max === 1 ? "person" : "people"}`}
            </p>
          )}
        </div>
        {rootsOn ? (
          <p className="max-w-[30ch] text-sm font-bold text-soft">
            You agree on the price in {p.firstName}&apos;s reply. {p.firstName}
            &apos;s usual price is €{p.priceEur} {priceModeLabel(p.priceMode)}.
          </p>
        ) : (
          <p className="text-right text-sm font-bold text-soft">
            <span className="display block text-[28px] text-acc">€{totalPrice(p.priceEur, p.priceMode, guests)}</span>
            {/* Say how the total comes about: a group price does not grow with the people. */}
            <span className="block text-fg">
              {p.priceMode === "PER_PERSON"
                ? `€${p.priceEur} × ${guests} ${guests === 1 ? "person" : "people"}`
                : `one price for the whole group, up to ${p.maxGuests}`}
            </span>
            in cash, on the day
          </p>
        )}
      </div>

      <Field label="Your name" name="name" required defaultValue={f.name} autoComplete="name" />
      <Field label="Email" name="email" type="email" required defaultValue={f.email} autoComplete="email" />
      <Field
        label="Phone (optional)"
        name="phone"
        type="tel"
        defaultValue={f.phone}
        autoComplete="tel"
        hint={`${p.firstName} only sees it after you both agree.`}
      />
      {rootsOn ? (
        <div className="grid gap-4">
          <div>
            <label className="label" htmlFor="bk-place">
              Town or village<span aria-hidden="true"> *</span>
            </label>
            <input
              id="bk-place"
              name="rootsPlace"
              className="inp"
              required
              maxLength={80}
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              aria-describedby="bk-place-hint"
            />
            <p id="bk-place-hint" className="mt-1 text-[13px] text-soft">
              The name your family used is fine, also an old one.
            </p>
          </div>
          <fieldset>
            <legend className="label">Languages you speak</legend>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(ROOTS_LANGUAGES) as RootsLang[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={langs.includes(l)}
                  onClick={() => setLangs(langs.includes(l) ? langs.filter((x) => x !== l) : [...langs, l])}
                  className={`${tile} ${langs.includes(l) ? on : off}`}
                >
                  {ROOTS_LANGUAGES[l]}
                </button>
              ))}
            </div>
            <input type="hidden" name="rootsLang" value={langs.join(",")} />
          </fieldset>
          <div>
          <label className="label" htmlFor="bk-story">
            What do you know?<span aria-hidden="true"> *</span>
          </label>
          <textarea
            id="bk-story"
            name="story"
            rows={4}
            required
            className="inp"
            defaultValue={f.story}
            aria-describedby="bk-story-hint"
            placeholder={`My grandmother grew up near ${place || "this place"}. We have one afternoon${
              langs.length ? ` and speak ${andList(langs.map((l) => ROOTS_LANGUAGES[l]))}` : ""
            }.`}
          />
          <p id="bk-story-hint" className="mt-1 text-[13px] text-soft">
            {ROOTS_PROMISE}
          </p>
          </div>
        </div>
      ) : (
        <div>
          <label className="label" htmlFor="bk-message">
            Message
          </label>
          <textarea
            id="bk-message"
            name="message"
            rows={3}
            className="inp"
            defaultValue={f.message}
            placeholder={`Anything ${p.firstName} should know?`}
          />
        </div>
      )}

      <button type="submit" className="btn-accent w-full" disabled={pending || !slot}>
        {pending ? "Sending…" : rootsOn ? "Send my request" : "Request to book"}
      </button>
      <p className="text-[13px] text-soft">No payment now. {p.firstName} answers first.</p>
    </form>
  );
}

function StepButton({ label, sign, disabled, onClick }: { label: string; sign: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-9 place-items-center border border-line bg-panel text-xl font-extrabold hover:bg-amber hover:text-onamber disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-panel disabled:hover:text-fg"
    >
      {sign}
    </button>
  );
}

function Field({
  label,
  name,
  hint,
  ...input
}: {
  label: string;
  name: string;
  hint?: string;
} & React.ComponentProps<"input">) {
  const id = `bk-${name}`;
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
        {input.required && <span aria-hidden="true"> *</span>}
      </label>
      <input id={id} name={name} className="inp" aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-[13px] text-soft">
          {hint}
        </p>
      )}
    </div>
  );
}
