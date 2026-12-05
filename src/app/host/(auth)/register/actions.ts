"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/app/host/(app)/actions";
import { listLocations } from "@/lib/ui/hostData";
import { actionErrorText, registerHost, type RegisterInput } from "@/lib/ui/pending";

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

async function parseRegistration(form: FormData): Promise<RegisterInput | string> {
  const name = text(form, "name");
  const email = text(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const phone = text(form, "phone");
  const locationSlug = text(form, "locationSlug");
  const languages = form.getAll("languages").map(String);
  if (!name || name.length > 80) return "Enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return "Enter a valid email address.";
  if (password.length < 8 || password.length > 200) return "Use a password of at least 8 characters.";
  if (phone.length > 40) return "Enter a shorter phone number.";
  if (!(await listLocations()).some((l) => l.slug === locationSlug)) return "Pick your place.";
  if (languages.length === 0) return "Pick at least one language you speak.";
  if (form.get("allowed") !== "on") return "Confirm that you are allowed to host guests under your local rules.";
  return { name, email, password, phone, locationSlug, languages, isFounder: form.get("isFounder") === "on" };
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const input = await parseRegistration(form);
  if (typeof input === "string") return { error: input };
  try {
    await registerHost(input);
  } catch (e) {
    const message = actionErrorText(e);
    if (message) return { error: message };
    throw e;
  }
  redirect("/host/login");
}
