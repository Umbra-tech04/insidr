"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/host/(app)/actions";
import { PROFILE_QUESTIONS } from "@/lib/domain/profile";
import { formLanguages } from "@/lib/ui/languages";
import { actionErrorText, saveHostProfile } from "@/lib/ui/pending";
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
  try {
    await saveHostProfile(hostId, input);
  } catch (e) {
    const message = actionErrorText(e);
    if (message) return { error: message };
    throw e;
  }
  revalidatePath("/host", "layout");
  return { error: null, ok: "Saved. This is what visitors see now." };
}
