"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/host/(app)/actions";
import { listCategories } from "@/lib/services/categories";
import { getHostDashboard } from "@/lib/services/queries";
import { createProgram, actionErrorText } from "@/lib/ui/pending";
import { requireHostId } from "@/lib/ui/session";
import { parseProgram } from "./parse";

const ECHO = ["title", "description", "locationId", "priceEur", "priceMode", "groupType", "maxGuests", "durationMinutes", "meetingPoint"];

export async function createTour(_: FormState, form: FormData): Promise<FormState> {
  const hostId = await requireHostId();
  const values = { ...Object.fromEntries(ECHO.map((k) => [k, String(form.get(k) ?? "")])), tags: form.getAll("tags").map(String) };
  const d = await getHostDashboard(hostId);
  const { used, max } = d.limits.programs;
  if (max !== null && used >= max) return { error: `Your plan covers ${max} tours. Upgrade to Pro for unlimited tours.`, values };
  const categories = (await listCategories()).map((c) => c.slug);
  const parsed = parseProgram(form, d.locations.map((l) => l.location.id), categories);
  if ("error" in parsed) return { error: parsed.error, values };
  let id: string;
  try {
    id = await createProgram(hostId, parsed.input);
  } catch (e) {
    const text = actionErrorText(e);
    if (text) return { error: text, values };
    throw e;
  }
  revalidatePath("/host", "layout");
  redirect(`/host/times?new=${encodeURIComponent(id)}`);
}
