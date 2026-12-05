import type { Metadata } from "next";
import { Anybody, Manrope } from "next/font/google";
import { InlineScript } from "@/components/InlineScript";
import { TopBar } from "@/components/TopBar";
import "./globals.css";

const display = Anybody({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--f-display" });
const body = Manrope({ subsets: ["latin", "latin-ext"], variable: "--f-body" });

export const metadata: Metadata = {
  title: { default: "insidrs", template: "%s · insidrs" },
  description: "Meet the locals who have time for you. Say where, when and how many of you.",
};

// Runs before the first paint, so a saved light theme never flashes dark.
// ?theme=light|dark in the URL sets the saved theme (handy for demos and review screenshots).
const THEME_SCRIPT = `try{var t=new URLSearchParams(location.search).get("theme");if(t==="light"||t==="dark")localStorage.setItem("insidrs-theme",t);if(localStorage.getItem("insidrs-theme")==="light")document.documentElement.classList.add("light")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <body>
        <InlineScript html={THEME_SCRIPT} />
        <TopBar />
        {children}
      </body>
    </html>
  );
}
