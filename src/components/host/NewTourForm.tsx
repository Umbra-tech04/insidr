"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/host/(app)/actions";
import { createTour } from "@/app/host/(app)/tours/new/actions";
import { Select } from "@/components/Select";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { RouteEditor } from "./RouteEditor";

type Place = { id: string; name: string; center: [number, number] };

export function NewTourForm({ places, categories }: { places: Place[]; categories: { slug: string; label: string }[] }) {
  // Checked by the server, then it moves on to My times: the button is busy until then, with no "done" state.
  const [state, action, pending] = useActionState<FormState, FormData>(createTour, { error: null });
  const v = (state.values ?? {}) as Record<string, string | undefined> & { tags?: string[] };
  const [placeId, setPlaceId] = useState(places[0]?.id ?? "");
  const center = places.find((p) => p.id === placeId)?.center ?? places[0].center;

  return (
    <form action={action} className="grid gap-5" aria-busy={pending || undefined}>
      {state.error && (
        <p className="note-bad enter" role="alert">
          {state.error}
        </p>
      )}
      <section className="panel grid gap-4 p-5">
        <Field id="title" label="Title">
          <input className="inp" id="title" name="title" required maxLength={100} defaultValue={v.title} />
        </Field>
        <Field id="description" label="What happens">
          <textarea className="inp" id="description" name="description" rows={5} required maxLength={3000} defaultValue={v.description} />
        </Field>
        <Field id="locationId" label="Place">
          <Select
            id="locationId"
            name="locationId"
            defaultValue={v.locationId ?? placeId}
            onChange={setPlaceId}
            options={places.map((p) => ({ value: p.id, label: p.name }))}
          />
        </Field>
        <fieldset>
          <legend className="label">Interests (pick at least one)</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {categories.map(({ slug: t, label }) => (
              <label key={t} className="flex items-center gap-2">
                <input type="checkbox" name="tags" value={t} defaultChecked={v.tags?.includes(t)} /> {label}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="panel grid gap-4 p-5 sm:grid-cols-2">
        <Field id="priceEur" label="Price (€)">
          <input className="inp" id="priceEur" name="priceEur" type="number" min="1" step="any" required defaultValue={v.priceEur} />
        </Field>
        <Choice name="priceMode" label="The price is" value={v.priceMode} options={[["PER_PERSON", "per person"], ["PER_GROUP", "per group"]]} />
        <Field id="maxGuests" label="Most guests">
          <input className="inp" id="maxGuests" name="maxGuests" type="number" min="1" max="30" required defaultValue={v.maxGuests} />
        </Field>
        <Choice
          name="groupType"
          label="Group"
          value={v.groupType}
          options={[["PRIVATE", "Private (one group per time)"], ["OPEN", "Open group"]]}
        />
        <Field id="durationMinutes" label="Length in minutes">
          <input className="inp" id="durationMinutes" name="durationMinutes" type="number" min="15" max="600" step="5" required defaultValue={v.durationMinutes} />
        </Field>
        <Field id="meetingPoint" label="Meeting point" hint="Guests only see this after you both agree.">
          <input className="inp" id="meetingPoint" name="meetingPoint" required maxLength={200} defaultValue={v.meetingPoint} />
        </Field>
      </section>

      <section className="panel grid gap-3 p-5">
        <h2 className="text-lg font-extrabold">Route</h2>
        <RouteEditor name="stops" center={center} />
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton busyLabel="Saving…">Save tour</SubmitButton>
        {/* Repeated here: the form is long and the top message is off screen when Save is pressed. */}
        {state.error && <p className="enter font-bold text-bad">{state.error}</p>}
      </div>
    </form>
  );
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-sm text-mute">{hint}</p>}
    </div>
  );
}

function Choice({ name, label, value, options }: { name: string; label: string; value?: string; options: [string, string][] }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="grid gap-1.5">
        {options.map(([v, text], i) => (
          <label key={v} className="flex items-center gap-2">
            <input type="radio" name={name} value={v} required defaultChecked={value ? value === v : i === 0} /> {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
