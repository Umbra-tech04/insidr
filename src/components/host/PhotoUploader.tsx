"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_PHOTO_BYTES, PHOTO_ACCEPT } from "@/app/host/(app)/profile/photoFile";
import { uploadPhoto, type UploadResult } from "@/app/host/(app)/profile/upload";
import { Spinner } from "@/components/ui/icons";

/** A photo on its way up: shown as its own tile from the moment it is picked, with the local preview. */
type Pending = { key: number; name: string; preview: string; sending: boolean };

/**
 * The host's photos as a grid: add from the device, remove, pick the main one.
 * Uploads land on the server at once; the list itself is saved with the profile form through the hidden "photos" field.
 * Not optimistic: each picked photo gets a tile at once, marked "Waiting…" then "Uploading…", and becomes a real
 * photo only when the server has stored it. A photo that fails leaves the grid and is named in the error below it.
 */
export function PhotoUploader({ initial, max }: { initial: string[]; max: number }) {
  const [photos, setPhotos] = useState(initial);
  const [pending, setPending] = useState<Pending[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const nextKey = useRef(1);
  // Blob previews not yet revoked, and whether the uploader is still on screen: leaving the page mid-upload frees
  // every preview and stops the queue (the photo already in flight finishes on the server, nothing more is sent).
  const previews = useRef(new Set<string>());
  const alive = useRef(true);
  useEffect(() => {
    const live = previews.current;
    alive.current = true;
    return () => {
      alive.current = false;
      live.forEach((url) => URL.revokeObjectURL(url));
      live.clear();
    };
  }, []);
  const busy = pending.length;
  const room = max - photos.length - busy;

  async function add(files: File[]) {
    setError(null);
    const errors: string[] = [];
    const take = files.slice(0, Math.max(0, room));
    if (files.length > take.length) errors.push(`You can have ${max} photos; the rest were left out.`);
    const queued = take.map((file) => ({ file, key: nextKey.current++, name: file.name, preview: URL.createObjectURL(file), sending: false }));
    queued.forEach((q) => previews.current.add(q.preview));
    setPending((p) => [...p, ...queued.map(({ key, name, preview, sending }) => ({ key, name, preview, sending }))]);
    // One request per photo: each stays under the upload size limit.
    for (const { file, key, preview } of queued) {
      if (!alive.current) return;
      setPending((p) => p.map((x) => (x.key === key ? { ...x, sending: true } : x)));
      const r: UploadResult | null = file.size > MAX_PHOTO_BYTES ? { error: `${file.name} is larger than 5 MB.` } : await send(file);
      if (!alive.current) return;
      const url = r?.url;
      if (url) setPhotos((p) => [...p, url]);
      else errors.push(r?.error ?? `${file.name} could not be uploaded.`);
      setPending((p) => p.filter((x) => x.key !== key));
      URL.revokeObjectURL(preview);
      previews.current.delete(preview);
    }
    if (errors.length) setError(errors.join(" "));
  }

  return (
    <div className="grid gap-3">
      <input type="hidden" name="photos" value={photos.join("\n")} />
      {photos.length + busy > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((src, i) => (
            <li key={src} className="grid gap-2">
              <div className="relative aspect-[4/3] overflow-hidden border border-line bg-card">
                {/* eslint-disable-next-line @next/next/no-img-element -- uploads and links from any host, no fixed domain for next/image */}
                <img src={src} alt={`Your photo ${i + 1} of ${photos.length}`} className="size-full object-cover" />
                {i === 0 && <span className="tag absolute top-2 left-2 border-transparent bg-amber text-onamber">Main photo</span>}
              </div>
              <div className="flex flex-wrap items-start gap-2">
                <button
                  type="button"
                  className="btn-line px-3 py-1.5 text-sm"
                  aria-label={`Remove photo ${i + 1}`}
                  onClick={() => setPhotos((p) => p.filter((x) => x !== src))}
                >
                  Remove
                </button>
                {i > 0 && (
                  <button
                    type="button"
                    className="btn-line px-3 py-1.5 text-sm"
                    aria-label={`Make photo ${i + 1} the main photo`}
                    onClick={() => setPhotos((p) => [src, ...p.filter((x) => x !== src)])}
                  >
                    Make main
                  </button>
                )}
              </div>
            </li>
          ))}
          {pending.map((p) => (
            <li key={`pending-${p.key}`} className="enter grid gap-2" aria-busy="true">
              <div className={`relative aspect-[4/3] overflow-hidden border border-line bg-card ${p.sending ? "skel" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a local blob preview of the picked file */}
                <img src={p.preview} alt="" className="size-full object-cover opacity-50" />
                <span className="tag absolute top-2 left-2 gap-2 border-transparent bg-panel text-fg">
                  {p.sending ? (
                    <>
                      <Spinner />
                      Uploading…
                    </>
                  ) : (
                    "Waiting…"
                  )}
                </span>
              </div>
              <p className="truncate text-sm text-soft">{p.name}</p>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={fileRef}
        type="file"
        accept={PHOTO_ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) void add(files);
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-line" disabled={room <= 0} onClick={() => fileRef.current?.click()}>
          + Add photos
        </button>
        <p className="text-sm text-soft" aria-live="polite">
          {busy > 0 ? `Uploading ${busy} ${busy === 1 ? "photo" : "photos"}…` : `${photos.length} of ${max}. JPEG, PNG or WebP, up to 5 MB each.`}
        </p>
      </div>
      {error && (
        <p className="note-bad enter" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

async function send(file: File) {
  const form = new FormData();
  form.append("photo", file);
  return uploadPhoto(form).catch(() => null);
}
