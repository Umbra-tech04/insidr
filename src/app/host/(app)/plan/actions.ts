"use server";

import type { FormState } from "@/app/host/(app)/actions";
import { pendingText, simulatePayment } from "@/lib/ui/pending";
import { requireHostId } from "@/lib/ui/session";

export async function pay(_: FormState, form: FormData): Promise<FormState> {
  const hostId = await requireHostId();
  const plan = form.get("plan");
  if (plan !== "STANDARD" && plan !== "PRO") return { error: "Pick a plan." };
  try {
    await simulatePayment(hostId, plan);
  } catch (e) {
    const message = pendingText(e);
    if (message) return { error: message };
    throw e;
  }
  return { error: null, ok: "Paid (simulated). You are active for another month." };
}
