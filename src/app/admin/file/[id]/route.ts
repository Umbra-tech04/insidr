import { io } from "next/cache";
import { isAdmin } from "@/lib/services/auth";
import { readVerificationFile } from "@/lib/services/verification";

const notFound = () => new Response("Not found", { status: 404 });

// Admin-only: anyone else gets the same 404 as for a missing file, so the URL reveals nothing.
export async function GET(_: Request, ctx: RouteContext<"/admin/file/[id]">) {
  const { id } = await ctx.params;
  await io();
  if (!(await isAdmin())) return notFound();
  const file = await readVerificationFile(id);
  if (!file) return notFound();
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
