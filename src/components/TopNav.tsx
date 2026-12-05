"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logOut } from "@/app/host/(app)/actions";
import { Initial } from "@/components/host/Initial";
import { LinkPending } from "@/components/ui/LinkPending";
import { SubmitButton } from "@/components/ui/SubmitButton";

export type Account = {
  name: string;
  photoUrl: string | null;
  /** "Standard plan, active until Tue 23 Feb" */
  plan: string;
  active: boolean;
  requests: number;
  visitorHref: string | null;
};

const LINKS = [
  { href: "/", label: "Find a local", on: (p: string) => p === "/" || p.startsWith("/programs") },
  { href: "/roots", label: "Family village", on: (p: string) => p.startsWith("/roots") },
  { href: "/host", label: "I'm hosting", on: (p: string) => p.startsWith("/host") },
] as const;

const item = "flex items-center justify-between gap-3 px-3.5 py-2.5 font-bold";

function Face({ account, size }: { account: Account; size: number }) {
  return account.photoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- host photos are arbitrary external URLs
    <img src={account.photoUrl} alt="" width={size} height={size} className="shrink-0 object-cover" style={{ width: size, height: size }} />
  ) : (
    <Initial name={account.name} size={size} />
  );
}

/** Everything the signed-in host reaches from the bar: plan state, requests, their public page, settings, log out. */
function AccountItems({ account, onPick }: { account: Account; onPick: () => void }) {
  return (
    <>
      <Link href="/host/settings" onClick={onPick} className="grid gap-0.5 border-b border-line px-3.5 py-3 hover:bg-card">
        <span className="text-xs font-bold tracking-wide text-mute uppercase">Your plan</span>
        <span className={`text-sm font-bold ${account.active ? "text-ok" : "text-bad"}`}>{account.plan}</span>
      </Link>
      <Link href="/host" onClick={onPick} className={`${item} hover:bg-card`}>
        Requests
        {account.requests > 0 && <b className="min-w-7 bg-fg px-1.5 text-center text-[13px] text-on">{account.requests}</b>}
      </Link>
      {account.visitorHref && (
        <Link href={account.visitorHref} onClick={onPick} className={`${item} hover:bg-card`}>
          My page as visitors see it
        </Link>
      )}
      <Link href="/host/settings" onClick={onPick} className={`${item} hover:bg-card`}>
        Settings
      </Link>
      <form action={logOut} className="border-t border-line">
        <SubmitButton className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2.5 text-left font-bold hover:bg-card" busyLabel="Logging out…">
          Log out
        </SubmitButton>
      </form>
    </>
  );
}

export function TopNav({ account }: { account: Account | null }) {
  const path = usePathname();
  // A panel belongs to the page it was opened on, so moving to another page closes it.
  const [opened, setOpened] = useState<{ panel: "menu" | "account"; path: string } | null>(null);
  const open = opened?.path === path ? opened.panel : null;
  const setOpen = (panel: "menu" | "account" | null) => setOpened(panel && { panel, path });
  const root = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpened(null);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      (open === "menu" ? menuButton : accountButton).current?.focus();
      setOpened(null);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const close = () => setOpen(null);

  const links = (stacked: boolean) =>
    LINKS.map(({ href, label, on }) => {
      const active = on(path);
      return (
        <Link
          key={href}
          href={href}
          aria-current={active ? "page" : undefined}
          className={
            stacked
              ? `${item} ${active ? "bg-fg text-on" : "hover:bg-card"}`
              : `border px-3.5 py-2 text-sm font-bold ${active ? "border-fg bg-fg text-on" : "border-line bg-card hover:border-fg"}`
          }
        >
          {label}
          {/* Lights up while the page loads; always there, so the item never shifts. */}
          <LinkPending variant="dot" />
        </Link>
      );
    });

  return (
    <div ref={root} className="flex items-center gap-2">
      <nav aria-label="Main" className="hidden items-center gap-1.5 md:flex">
        {links(false)}
      </nav>

      {account && (
        <div className="relative hidden md:block">
          <button
            ref={accountButton}
            type="button"
            aria-expanded={open === "account"}
            aria-controls="account-menu"
            onClick={() => setOpen(open === "account" ? null : "account")}
            className={`flex cursor-pointer items-center gap-2.5 border py-1 pr-3 pl-1 text-sm font-bold ${
              open === "account" ? "border-fg bg-card" : "border-line bg-card hover:border-fg"
            }`}
          >
            <Face account={account} size={30} />
            <span className="max-w-40 truncate">{account.name}</span>
            <span aria-hidden className="text-[10px]">
              ▼
            </span>
          </button>
          {open === "account" && (
            <div id="account-menu" className="panel absolute top-full right-0 mt-2 grid w-72 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.7)]">
              <AccountItems account={account} onPick={close} />
            </div>
          )}
        </div>
      )}

      <button
        ref={menuButton}
        type="button"
        aria-expanded={open === "menu"}
        aria-controls="site-menu"
        onClick={() => setOpen(open === "menu" ? null : "menu")}
        className="flex cursor-pointer items-center gap-2 border border-line bg-card px-3 py-2 text-sm font-bold md:hidden"
      >
        {account && <Face account={account} size={22} />}
        Menu
        <span aria-hidden className="text-[10px]">
          {open === "menu" ? "▲" : "▼"}
        </span>
      </button>
      {open === "menu" && (
        <div id="site-menu" className="absolute inset-x-0 top-full grid border-b border-line bg-panel shadow-[0_18px_40px_-18px_rgb(0_0_0/0.7)] md:hidden">
          <nav aria-label="Main" className="grid border-b border-line py-1">
            {links(true)}
          </nav>
          {account && (
            <div className="grid">
              <div className="flex items-center gap-3 px-3.5 pt-3 pb-1">
                <Face account={account} size={32} />
                <strong className="truncate">{account.name}</strong>
              </div>
              <AccountItems account={account} onPick={close} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
