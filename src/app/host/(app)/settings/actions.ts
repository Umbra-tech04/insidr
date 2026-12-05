"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/host/(app)/actions";
import { dayLabel } from "@/lib/ui/format";
import { paidUntil } from "@/lib/ui/hostData";
import { simulatePayment } from "@/lib/services/subscription";
import { actionErrorText } from "@/lib/ui/pending";
import { requireHostId } from "@/lib/ui/session";

export async function pay(_: FormState, form: FormData): Promise<FormState> {
  const hostId = await requireHostId();
  const plan = form.get("plan");
  if (plan !== "STANDARD" && plan !== "PRO") return { error: "Pick a plan." };
  try {
    await simulatePayment(hostId, plan);
  } catch (e) {
    const message = actionErrorText(e);
    if (message) return { error: message };
    throw e;
  }
  revalidatePath("/host", "layout");
  if (plan === "PRO") return { error: null, ok: "You are on Pro now." };
  const until = await paidUntil(hostId);
  return { error: null, ok: until ? `Paid. You are covered until ${dayLabel(until)}.` : "Paid." };
}
