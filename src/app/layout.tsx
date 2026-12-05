import type { Metadata } from "next";
import { Anybody, Manrope } from "next/font/google";
import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { ToastProvider } from "@/components/ui/Toast";
import "./globals.css";

const display = Anybody({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--f-display" });
const body = Manrope({ subsets: ["latin", "latin-ext"], variable: "--f-body" });

export const metadata: Metadata = {
  title: { default: "insidRS", template: "%s · insidRS" },
  description: "Meet the locals who have time for you. Say where, when and how many of you.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        {/* At the root, so every page shares one toast stack and a toast raised just before a navigation survives it. */}
        <ToastProvider>
          <TopBar />
          {children}
          <footer className="mx-auto flex max-w-[1240px] flex-wrap gap-x-6 gap-y-2 px-[clamp(16px,4vw,52px)] pt-16 pb-10 text-sm text-mute">
            <span>insidRS · Vojvodina</span>
            <Link href="/credits" className="btn-line px-3 py-1.5 text-sm">
              Photo credits
            </Link>
          </footer>
        </ToastProvider>
      </body>
    </html>
  );
}
