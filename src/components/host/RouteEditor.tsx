"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";

const RouteMap = dynamic(() => import("./RouteMap"), {
  ssr: false,
  // The map script loads after the page: hold its exact space with a sweeping block, so nothing jumps when it lands.
  loading: () => <div className="skel grid h-[360px] place-items-center border border-line text-mute">Loading the map…</div>,
});

const MAX_STOPS = 20;
type Stop = { key: number; name: string; lat: number; lng: number; note: string };
const round = (n: number) => Math.round(n * 1e6) / 1e6;

/** Map + list of stops. The stops travel with the form as JSON (StopInput[]) in a hidden input called `name`. */
export function RouteEditor({ name, center }: { name: string; center: [number, number] }) {
  const [stops, setStops] = useState<Stop[]>([]);
  const nextKey = useRef(1);

  const add = useCallback((lat: number, lng: number) => {
    const key = nextKey.current++;
    setStops((s) =>
      s.length >= MAX_STOPS ? s : [...s, { key, name: `Stop ${s.length + 1}`, lat: round(lat), lng: round(lng), note: "" }],
    );
  }, []);
  const update = (key: number, patch: Partial<Stop>) => setStops((s) => s.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const move = (i: number, by: -1 | 1) =>
    setStops((s) => {
      const next = [...s];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return next;
    });

  const json = JSON.stringify(stops.map(({ name, lat, lng, note }) => ({ name, lat, lng, note: note.trim() || null })));

  return (
    <div className="grid gap-3">
      <p className="text-soft">
        Click the map to add a stop. Only you see the route. Guests see who you are, not where you walk.
      </p>
      <input type="hidden" name={name} value={json} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <RouteMap center={center} stops={stops} onAdd={add} />
        <div className="grid content-start gap-2">
          {stops.length === 0 && <p className="text-mute">No stops yet.</p>}
          {stops.length >= MAX_STOPS && <p className="text-sm text-mute">That is the most stops a route can have.</p>}
          <ol className="grid gap-2">
            {stops.map((s, i) => (
              <li key={s.key} className="enter grid grid-cols-[28px_minmax(0,1fr)] gap-x-2.5 gap-y-1.5 border border-line bg-card p-2.5">
                <span className="grid h-7 place-items-center bg-amber text-sm font-extrabold text-onamber">{i + 1}</span>
                <input
                  className="inp py-1.5"
                  aria-label={`Name of stop ${i + 1}`}
                  value={s.name}
                  maxLength={80}
                  onChange={(e) => update(s.key, { name: e.target.value })}
                />
                <input
                  className="inp col-start-2 py-1.5 text-sm"
                  aria-label={`Note for stop ${i + 1}`}
                  placeholder="Note (optional)"
                  value={s.note}
                  maxLength={300}
                  onChange={(e) => update(s.key, { note: e.target.value })}
                />
                <div className="col-start-2 flex flex-wrap gap-2">
                  <button type="button" className="btn-line px-2.5 py-1 text-sm" aria-label={`Move stop ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                    ↑ Up
                  </button>
                  <button
                    type="button"
                    className="btn-line px-2.5 py-1 text-sm"
                    aria-label={`Move stop ${i + 1} down`}
                    disabled={i === stops.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ↓ Down
                  </button>
                  <button
                    type="button"
                    className="btn-line px-2.5 py-1 text-sm"
                    aria-label={`Remove stop ${i + 1}`}
                    onClick={() => setStops((all) => all.filter((x) => x.key !== s.key))}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
