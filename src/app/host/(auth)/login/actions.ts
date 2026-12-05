"use server";

import { redirect } from "next/navigation";
import { signIn } from "@/lib/ui/session";

export type LoginState = { error: string | null; email: string };

export async function logIn(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  if (!(await signIn(email, password))) return { error: "That email and password do not match.", email };
  redirect("/host");
}
