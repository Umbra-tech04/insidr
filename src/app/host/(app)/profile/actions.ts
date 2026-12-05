"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/host/(app)/actions";
import { HOSTS_PATH_PREFIX, PROFILE_QUESTIONS } from "@/lib/domain/profile";
import { formLanguages } from "@/lib/ui/languages";
import { updateHostProfile } from "@/lib/services/profile";
import { actionErrorText } from "@/lib/ui/pending";
import { requireHostId } from "@/lib/ui/session";

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const hostId = await requireHostId();
  // The backend's validateProfile trims and checks lengths, counts and links; its message is shown as is.
  const input = {
    tagline: text(form, "tagline"),
    answers: PROFILE_QUESTIONS.map((_, i) => text(form, `answer${i}`)),
    photoUrls: text(form, "photos").split(/\r?\n/).map((p) => p.trim()).filter(Boolean),
    languages: formLanguages(form),
  };
  // The form only ever sends addresses the uploader returned; an outside address would let a third party track visitors.
  if (!input.photoUrls.every((url) => url.startsWith(`/uploads/${hostId}/`) || url.startsWith(HOSTS_PATH_PREFIX))) {
    return { error: "Upload your photos here. Links to other sites are not accepted." };
  }
  try {
    await updateHostProfile(hostId, input);
  } catch (e) {
    const message = actionErrorText(e);
    if (message) return { error: message };
    throw e;
  }
  revalidatePath("/host", "layout");
  return { error: null, ok: "Saved. This is what visitors see now." };
}
