import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { MAX_PHOTO_BYTES, photoExtension } from "@/app/host/(app)/profile/photoFile";

export type UploadResult = { url: string; error?: undefined } | { url?: undefined; error: string };

/**
 * Checks one uploaded photo (at most 5 MB, JPEG, PNG or WebP by its first bytes) and stores it as
 * public/uploads/<folder>/<uuid>.<ext>, returning its /uploads/… address. Call only after the caller's login check.
 * shortcut: files sit in public/uploads on this machine, removed or unsaved photos are never deleted, and `next start`
 * serves only files that existed at build time; a real deployment needs object storage (or a route that streams them).
 */
export async function savePhoto(file: FormDataEntryValue | null, folder: string): Promise<UploadResult> {
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a photo." };
  if (file.size > MAX_PHOTO_BYTES) return { error: `${file.name} is larger than 5 MB.` };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = photoExtension(bytes, file.type);
  if (!ext) return { error: `${file.name} is not a JPEG, PNG or WebP photo.` };
  // The folder is a cuid or a fixed word; the check keeps it from ever leaving public/uploads.
  if (!/^[a-z0-9]+$/i.test(folder)) return { error: "Could not save the photo." };
  const name = `${randomUUID()}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads", folder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), bytes);
  return { url: `/uploads/${folder}/${name}` };
}
