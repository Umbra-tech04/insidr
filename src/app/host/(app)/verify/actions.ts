"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/host/(app)/actions";
import { getHostDashboard } from "@/lib/services/queries";
import { submitVerification } from "@/lib/services/verification";
import { actionErrorText } from "@/lib/ui/pending";
import { requireHostId } from "@/lib/ui/session";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "application/pdf": [".pdf"],
};
const BAD_FILE = "Use a JPG, PNG or PDF file up to 5 MB.";

export async function sendForReview(_: FormState, form: FormData): Promise<FormState> {
  const hostId = await requireHostId();
  const locationId = String(form.get("locationId") ?? "");
  const file = form.get("file");
  const { locations } = await getHostDashboard(hostId);
  if (!locations.some((l) => l.location.id === locationId)) return { error: "Pick one of your places." };
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES) return { error: BAD_FILE };
  // Both the declared type and the file name must agree: either alone is easy to get wrong.
  const name = file.name.toLowerCase();
  if (!Object.hasOwn(TYPES, file.type) || !TYPES[file.type].some((ext) => name.endsWith(ext))) return { error: BAD_FILE };
  let status: "PENDING" | "APPROVED";
  try {
    ({ status } = await submitVerification(hostId, locationId, file));
  } catch (e) {
    const message = actionErrorText(e);
    if (message) return { error: message };
    throw e;
  }
  revalidatePath("/host", "layout");
  return { error: null, ok: status === "APPROVED" ? "Verified. Your badge is live." : "Sent for review." };
}
