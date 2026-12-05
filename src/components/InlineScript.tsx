"use client";

/** Inline script that runs while the HTML is parsed (see next docs: guides/preventing-flash-before-hydration.md). */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
