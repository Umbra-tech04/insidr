"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/host/(app)/actions";
import { actionErrorText, simulatePayment } from "@/lib/ui/pending";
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
  return { error: null, ok: plan === "PRO" ? "You are on Pro now (simulated payment)." : "Paid (simulated). You are covered for another month." };
}
