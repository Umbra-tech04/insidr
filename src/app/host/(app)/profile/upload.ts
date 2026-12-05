"use server";

import { savePhoto, type UploadResult } from "@/lib/ui/photoStore";
import { requireHostId } from "@/lib/ui/session";

export type { UploadResult };

/**
 * Stores one photo for the logged-in host and returns its /uploads/… address. Nothing is written to the database:
 * the profile form saves the final list. One file per call keeps each request under the Server Action body limit.
 * The checks and the storage shortcut live in savePhoto.
 */
export async function uploadPhoto(form: FormData): Promise<UploadResult> {
  const hostId = await requireHostId();
  return savePhoto(form.get("photo"), hostId);
}
