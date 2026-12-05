"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/host/(app)/actions";
import { adminLogout, requireAdmin } from "@/lib/services/auth";
import { BookingError } from "@/lib/services/bookings";
import { decideVerification } from "@/lib/services/verification";
import { errorText } from "@/lib/ui/format";
import { DOC_TYPES, FIRST_YEAR } from "./docTypes";

export async function decide(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const approve = form.get("decision") === "approve";
  const docType = String(form.get("docType") ?? "");
  const year = Number(String(form.get("sinceYear") ?? "").trim() || NaN);
  const thisYear = new Date().getFullYear();
  const yearOk = Number.isInteger(year) && year >= FIRST_YEAR && year <= thisYear;
  const typeOk = docType in DOC_TYPES;
  if (approve && !typeOk) return { error: "Pick the document type before you approve." };
  if (approve && !yearOk) return { error: `Enter the year they moved here, between ${FIRST_YEAR} and ${thisYear}.` };
  try {
    await decideVerification(id, { approve, ...(typeOk ? { docType } : {}), ...(yearOk ? { sinceYear: year } : {}) }, "ADMIN");
  } catch (e) {
    if (!(e instanceof BookingError)) throw e;
    if (e.code === "BAD_STATE") return { error: "Someone already decided this one." };
    return { error: e.code === "INVALID_INPUT" ? e.message : errorText(e.code) };
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/host", "layout");
  redirect("/admin/verifications?decided=1");
}

export async function logOutAdmin() {
  await adminLogout();
  redirect("/admin/login");
}
