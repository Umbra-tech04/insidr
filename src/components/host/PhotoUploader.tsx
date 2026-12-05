"use client";

import { useRef, useState } from "react";
import { MAX_PHOTO_BYTES, PHOTO_ACCEPT } from "@/app/host/(app)/profile/photoFile";
import { uploadPhoto, type UploadResult } from "@/app/host/(app)/profile/upload";

/**
 * The host's photos as a grid: add from the device, remove, pick the main one.
 * Uploads land on the server at once; the list itself is saved with the profile form through the hidden "photos" field.
 */
export function PhotoUploader({ initial, max }: { initial: string[]; max: number }) {
  const [photos, setPhotos] = useState(initial);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const room = max - photos.length - busy;

  async function add(files: File[]) {
    setError(null);
    const errors: string[] = [];
    const take = files.slice(0, Math.max(0, room));
    if (files.length > take.length) errors.push(`You can have ${max} photos; the rest were left out.`);
    setBusy((b) => b + take.length);
    // One request per photo: each stays under the upload size limit.
    for (const file of take) {
      const r: UploadResult | null = file.size > MAX_PHOTO_BYTES ? { error: `${file.name} is larger than 5 MB.` } : await send(file);
      const url = r?.url;
      if (url) setPhotos((p) => [...p, url]);
      else errors.push(r?.error ?? `${file.name} could not be uploaded.`);
      setBusy((b) => b - 1);
    }
    if (errors.length) setError(errors.join(" "));
  }

  return (
    <div className="grid gap-3">
      <input type="hidden" name="photos" value={photos.join("\n")} />
      {photos.length > 0 && (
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
          {busy > 0 ? `Uploading ${busy}…` : `${photos.length} of ${max}. JPEG, PNG or WebP, up to 5 MB each.`}
        </p>
      </div>
      {error && (
        <p className="note-bad" role="alert">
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
