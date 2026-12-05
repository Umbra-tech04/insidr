import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { dayLabel, timeLabel } from "@/lib/ui/format";
import { Skel, SkelScreen } from "@/components/ui/Skeleton";
import { LinkPending } from "@/components/ui/LinkPending";
import { listDevMail } from "@/lib/ui/devMail";

export const metadata: Metadata = { title: "Local mailbox" };

export default function DevMailPage() {
  if (process.env.DEV_TOOLS !== "true") notFound();
  return (
    <main className="plain mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-5 px-4 pb-24 pt-8">
      <div className="grid gap-2">
        <h1 className="display text-[clamp(34px,4.4vw,58px)] tracking-tight">Local mailbox</h1>
        <p className="text-lg text-soft">Emails are not sent from this machine yet. They land here.</p>
      </div>
      <Suspense fallback={<MailsSkeleton />}>
        <Mails />
      </Suspense>
    </main>
  );
}

async function Mails() {
  await io(); // the mailbox changes on every booking step: never bake it into the build
  const mails = await listDevMail();
  if (mails.length === 0) return <p className="text-mute">No emails yet.</p>;
  return (
    <ol className="grid min-w-0 gap-3">
      {mails.map((m) => {
        const sent = m.createdAt.toISOString();
        return (
          <li key={m.id} className="panel grid min-w-0 gap-2 p-5 [overflow-wrap:anywhere]">
            <div className="flex min-w-0 flex-wrap justify-between gap-x-4 text-sm text-mute">
              <span>To {m.to}</span>
              <time dateTime={sent}>
                {dayLabel(sent)}, {timeLabel(sent)}
              </time>
            </div>
            <strong className="text-lg leading-snug">{m.subject}</strong>
            <p className="whitespace-pre-wrap text-soft">{m.body}</p>
            {/* Only same-site paths become links: a mail body never sends anyone off the app. */}
            {m.link?.startsWith("/") && !m.link.startsWith("//") && (
              <Link className="btn-line w-fit max-w-full justify-start px-3 py-2 text-left text-sm font-bold [overflow-wrap:anywhere]" href={m.link}>
                {m.link}
                <LinkPending variant="spinner" />
              </Link>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Three mails while the mailbox is read: recipient and time, subject, body, link. */
function MailsSkeleton() {
  return (
    <SkelScreen label="Loading the mailbox" className="grid min-w-0 gap-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="panel grid gap-2 p-5">
          <div className="flex justify-between gap-4">
            <Skel className="h-4 w-48" />
            <Skel className="h-4 w-28" />
          </div>
          <Skel className="h-6 w-2/3" />
          <Skel className="h-4 w-full" />
          <Skel className="h-4 w-4/5" />
          <Skel className="h-9 w-56" />
        </div>
      ))}
    </SkelScreen>
  );
}
