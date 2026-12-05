"use client";

import { useEffect, useState } from "react";

/** Mobile "Request to book" bar: jumps to the panel, and steps aside while the panel itself is on screen. */
export function BookBar({ target }: { target: string }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const panel = document.getElementById(target);
    if (!panel) return;
    const io = new IntersectionObserver(([e]) => setHidden(e.isIntersecting));
    io.observe(panel);
    return () => io.disconnect();
  }, [target]);
  return (
    <a href={`#${target}`} className={`btn-accent fixed inset-x-3 bottom-3 z-30 lg:hidden ${hidden ? "hidden" : ""}`}>
      Request to book
    </a>
  );
}
