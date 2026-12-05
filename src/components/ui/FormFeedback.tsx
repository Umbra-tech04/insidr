"use client";

import { createContext, useContext, useState } from "react";

/**
 * What an ActionForm tells the SubmitButtons inside it. A host ActionForm sends through onSubmit, which
 * useFormStatus does not see, so the form itself says when it is pending, which button sent it, and how it ended.
 */
export type FormFeedback = {
  pending: boolean;
  /** The data-submit-id of the SubmitButton that sent the form, or null for any other submitter. */
  by: string | null;
  /** The latest result object; a new identity means a submit has just finished. */
  result: unknown;
  /** Whether that latest result was a success (no error). */
  ok: boolean;
};

export const FormFeedbackContext = createContext<FormFeedback | null>(null);
export const useFormFeedback = () => useContext(FormFeedbackContext);

/** Remembers which SubmitButton sent the form, read from the submit event's submitter. */
export function useSubmitter() {
  const [by, setBy] = useState<string | null>(null);
  const record = (e: React.FormEvent<HTMLFormElement>) => {
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    setBy(submitter?.getAttribute("data-submit-id") ?? null);
    return submitter;
  };
  return [by, record] as const;
}
