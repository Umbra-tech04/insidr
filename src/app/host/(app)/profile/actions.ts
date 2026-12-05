"use server";

import type { FormState } from "@/app/host/(app)/actions";
import { actionErrorText, saveHostProfile, type ProfileInput } from "@/lib/ui/pending";
import { requireHostId } from "@/lib/ui/session";

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const isWebUrl = (s: string) => URL.canParse(s) && ["http:", "https:"].includes(new URL(s).protocol);

function parseProfile(form: FormData): ProfileInput | string {
  const tagline = text(form, "tagline");
  const bio = text(form, "bio");
  const answers = [text(form, "answer0"), text(form, "answer1"), text(form, "answer2")] as [string, string, string];
  const languages = text(form, "languages").split(",").map((l) => l.trim()).filter(Boolean);
  const photos = text(form, "photos").split(/\r?\n/).map((p) => p.trim()).filter(Boolean);
  if (!tagline || tagline.length > 120) return "Write your first line (up to 120 characters).";
  if (!bio || bio.length > 3000) return "Tell guests about you (up to 3000 characters).";
  if (answers.some((a) => a.length > 300)) return "Keep each answer under 300 characters.";
  if (languages.length > 10 || languages.some((l) => l.length > 30)) return "List up to 10 languages, separated by commas.";
  if (photos.length > 6 || !photos.every(isWebUrl)) return "Add up to 6 photo links, one per line, each starting with https://.";
  return { tagline, bio, answers, languages, photos };
}

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const hostId = await requireHostId();
  const input = parseProfile(form);
  if (typeof input === "string") return { error: input };
  try {
    await saveHostProfile(hostId, input);
  } catch (e) {
    const message = actionErrorText(e);
    if (message) return { error: message };
    throw e;
  }
  return { error: null, ok: "Saved. This is what visitors see now." };
}
