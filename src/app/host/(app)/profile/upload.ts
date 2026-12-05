"use server";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { requireHostId } from "@/lib/ui/session";
import { MAX_PHOTO_BYTES, photoExtension } from "./photoFile";

export type UploadResult = { url: string; error?: undefined } | { url?: undefined; error: string };

/**
 * Stores one photo for the logged-in host and returns its /uploads/… address. Nothing is written to the database:
 * the profile form saves the final list. One file per call keeps each request under the Server Action body limit.
 * shortcut: files sit in public/uploads on this machine, removed or unsaved photos are never deleted, and `next start`
 * serves only files that existed at build time; a real deployment needs object storage (or a route that streams them).
 */
export async function uploadPhoto(form: FormData): Promise<UploadResult> {
  const hostId = await requireHostId();
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a photo." };
  if (file.size > MAX_PHOTO_BYTES) return { error: `${file.name} is larger than 5 MB.` };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = photoExtension(bytes, file.type);
  if (!ext) return { error: `${file.name} is not a JPEG, PNG or WebP photo.` };
  // Host ids are cuids; the check keeps the folder name from ever leaving public/uploads.
  if (!/^[a-z0-9]+$/i.test(hostId)) return { error: "Could not save the photo." };
  const name = `${randomUUID()}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads", hostId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), bytes);
  return { url: `/uploads/${hostId}/${name}` };
}
