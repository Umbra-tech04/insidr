"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Runs one async action for one control: `busy` while it runs, `done` for 1.2s after, then rest.
 * A second run while one is in flight is dropped (resolves to undefined). A failure resets to rest at once
 * and rethrows, so the caller decides where to report it (inline, or a toast if the control is gone).
 */
export function useAction<A extends unknown[], R>(action: (...args: A) => Promise<R>, { doneMs = 1200 } = {}) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const actionRef = useRef(action);
  const running = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    actionRef.current = action;
  }, [action]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (state !== "done") return;
    const timer = window.setTimeout(() => setState("idle"), doneMs);
    return () => window.clearTimeout(timer);
  }, [state, doneMs]);

  const run = useCallback(
    async (...args: A): Promise<R | undefined> => {
      if (running.current) return undefined;
      running.current = true;
      setState("busy");
      try {
        const result = await actionRef.current(...args);
        if (mounted.current) setState(doneMs > 0 ? "done" : "idle");
        return result;
      } catch (error) {
        if (mounted.current) setState("idle");
        throw error;
      } finally {
        running.current = false;
      }
    },
    [doneMs],
  );

  return { run, busy: state === "busy", done: state === "done" };
}
