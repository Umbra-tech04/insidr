"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export type NavItem = { href: string; label: string; count?: number };

export function HostNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  // On phones the menu is a sideways strip: bring the current page into view so people see where they are.
  useEffect(() => {
    const active = nav.current?.querySelector<HTMLElement>("[aria-current=page]");
    if (nav.current && active) nav.current.scrollLeft = active.offsetLeft - 16;
  }, [path]);
  return (
    <nav ref={nav} aria-label="Hosting" className="-mx-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:grid md:px-0">
      {items.map(({ href, label, count }) => {
        const active = href === "/host" ? path === href : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center justify-between gap-3 px-3.5 py-3 font-bold ${
              active ? "bg-fg text-on" : "text-soft hover:bg-card"
            }`}
          >
            {label}
            {count !== undefined && (
              <b className={`min-w-7 px-1.5 text-center text-[13px] ${active ? "bg-on text-fg" : "bg-card"}`}>{count}</b>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
