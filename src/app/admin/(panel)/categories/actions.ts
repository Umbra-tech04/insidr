"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/host/(app)/actions";
import { requireAdmin } from "@/lib/services/auth";
import { BookingError } from "@/lib/services/bookings";
import { createCategory, deleteCategory, updateCategory } from "@/lib/services/categories";
import { errorText } from "@/lib/ui/format";
import { savePhoto } from "@/lib/ui/photoStore";

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

/** Runs one category change behind requireAdmin and turns a service refusal into words for the admin. */
async function run(change: () => Promise<unknown>, ok: string): Promise<FormState> {
  try {
    await change();
  } catch (e) {
    if (!(e instanceof BookingError)) throw e;
    // The category service writes INVALID_INPUT, BAD_STATE and NOT_FOUND messages for people.
    return { error: ["INVALID_INPUT", "BAD_STATE", "NOT_FOUND"].includes(e.code) ? e.message : errorText(e.code) };
  }
  // Categories show on the home page, in the tour form and in search, so every page is refreshed.
  revalidatePath("/", "layout");
  return { error: null, ok };
}

/** The photo field, when a file was chosen: its saved address, or the reason it was refused. */
async function photoFrom(form: FormData): Promise<{ url?: string; error?: string }> {
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return {};
  return savePhoto(file, "categories");
}

export async function addCategory(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const photo = await photoFrom(form);
  if (photo.error) return { error: photo.error };
  return run(() => createCategory({ label: text(form, "label"), photoUrl: photo.url ?? null }), "Added.");
}

export async function renameCategory(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  return run(() => updateCategory(text(form, "slug"), { label: text(form, "label") }), "Renamed.");
}

export async function replaceCategoryPhoto(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const photo = await photoFrom(form);
  if (photo.error) return { error: photo.error };
  if (!photo.url) return { error: "Choose a photo." };
  return run(() => updateCategory(text(form, "slug"), { photoUrl: photo.url }), "Photo replaced.");
}

export async function removeCategoryPhoto(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  return run(() => updateCategory(text(form, "slug"), { photoUrl: null }), "Photo removed.");
}

export async function removeCategory(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const state = await run(() => deleteCategory(text(form, "slug")), "Deleted.");
  // The edit panel belonged to the deleted category: go back to the plain list, where its row is gone.
  if (!state.error) redirect("/admin/categories");
  return state;
}
