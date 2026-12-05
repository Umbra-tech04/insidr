"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/host/(app)/actions";
import { getHostDashboard } from "@/lib/services/queries";
import { addSlot } from "@/lib/services/programs";
import { actionErrorText } from "@/lib/ui/pending";
import { requireHostId } from "@/lib/ui/session";
import { belgradeTime } from "./parse";

export async function addTime(_: FormState, form: FormData): Promise<FormState> {
  const hostId = await requireHostId();
  const values = {
    programId: String(form.get("programId") ?? ""),
    date: String(form.get("date") ?? ""),
    time: String(form.get("time") ?? ""),
  };
  const { programs } = await getHostDashboard(hostId);
  if (!programs.some((p) => p.id === values.programId)) return { error: "Pick one of your tours.", values };
  const startsAt = belgradeTime(values.date, values.time);
  if (!startsAt) return { error: "Pick a day and a start time.", values };
  if (startsAt <= new Date()) return { error: "Pick a time in the future.", values };
  try {
    await addSlot(hostId, values.programId, startsAt);
  } catch (e) {
    const text = actionErrorText(e);
    if (text) return { error: text, values };
    throw e;
  }
  revalidatePath("/host", "layout");
  return { error: null, ok: "Time added. Guests can ask for it now." };
}
