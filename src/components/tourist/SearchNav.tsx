"use client";

import Form from "next/form";
import { useRouter } from "next/navigation";
import { createContext, useContext, useMemo, useTransition } from "react";
import { FormFeedbackContext, useSubmitter } from "@/components/ui/FormFeedback";

type SearchNav = { pending: boolean; go: (href: string, scroll?: boolean) => void };
const SearchNavContext = createContext<SearchNav | null>(null);

/**
 * One search navigation for a results screen (home, roots): the search form sends through it, and the results below
 * read `pending` to dim while the new results load. A transition keeps the old results on screen meanwhile, so the
 * screen never flashes empty; `pending` is the only sign that a search is running.
 */
export function SearchNavProvider({ children }: { children: React.ReactNode }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const nav = useMemo<SearchNav>(() => ({ pending, go: (href, scroll = false) => start(() => router.push(href, { scroll })) }), [pending, router]);
  return <SearchNavContext value={nav}>{children}</SearchNavContext>;
}

export const useSearchNav = () => useContext(SearchNavContext);

/** Results that fade back while a new search loads (opacity only), and say so to assistive tech. */
export function SearchResults({ children }: { children: React.ReactNode }) {
  const pending = useSearchNav()?.pending ?? false;
  return (
    <div aria-busy={pending || undefined} className={`transition-opacity duration-150 ${pending ? "opacity-55" : ""}`}>
      {children}
    </div>
  );
}

/**
 * A GET search form (next/form: prefetches, works without JavaScript) whose navigation runs in a transition, so the
 * form knows it is searching: `aria-busy`, a thin bar along its top edge, and a SubmitButton inside turns busy when it
 * sent the form. Inside a SearchNavProvider the results below dim as well.
 */
export function SearchForm({ action, className = "", children }: { action: string; className?: string; children: React.ReactNode }) {
  const shared = useSearchNav();
  const [ownPending, start] = useTransition();
  const router = useRouter();
  const pending = shared ? shared.pending : ownPending;
  const [by, recordSubmitter] = useSubmitter();
  const feedback = useMemo(() => ({ pending, by, result: null, ok: false }), [pending, by]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const submitter = recordSubmitter(e);
    e.preventDefault();
    const query = new URLSearchParams();
    for (const [k, v] of new FormData(e.currentTarget, submitter ?? null)) if (typeof v === "string") query.append(k, v);
    const href = `${action}?${query}`;
    if (shared) shared.go(href);
    else start(() => router.push(href, { scroll: false }));
  }

  return (
    <Form action={action} scroll={false} onSubmit={onSubmit} aria-busy={pending || undefined} className={`relative ${className}`}>
      {pending && <span className="link-pending-bar" aria-hidden="true" />}
      <span className="sr-only" role="status">
        {pending ? "Searching…" : ""}
      </span>
      <FormFeedbackContext value={feedback}>{children}</FormFeedbackContext>
    </Form>
  );
}
