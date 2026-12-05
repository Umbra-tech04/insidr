"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/app/host/(app)/actions";
import { adminLogin } from "@/lib/services/auth";
import { BookingError } from "@/lib/services/bookings";

export async function logInAdmin(_: FormState, form: FormData): Promise<FormState> {
  try {
    await adminLogin(String(form.get("password") ?? ""));
  } catch (e) {
    if (e instanceof BookingError && e.code === "FORBIDDEN") return { error: "That password is not right." };
    throw e;
  }
  redirect("/admin");
}
