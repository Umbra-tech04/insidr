"use client";

import { startTransition, useActionState, useMemo, type FormEvent } from "react";
import type { FormState } from "@/app/host/(app)/actions";
import { useSendGuard, useSubmitter } from "@/components/ui/FormFeedback";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/**
 * One Server Action behind one or more small host forms whose result may remove the form itself (accept, decline,
 * cancel). `onSuccess` runs as soon as the action returns without an error, before the new page data unmounts the
 * form, so it can raise a toast for a change the screen no longer shows.
 *
 * Put `formProps` on each <form> and wrap the buttons in <FormFeedbackContext value={feedback}>: only the
 * SubmitButton that sent a form turns busy. action= stays the bare Server Action, so the form is still a POST before
 * hydration; once hydrated, onSubmit sends it instead (and React does not clear the fields after a form action).
 */
export function useHostForm(action: Action, onSuccess?: (form: FormData, result: FormState) => void) {
  // Only the pre-hydration POST goes through this one; its result (if any) seeds the client-side state below.
  const [posted, postAction] = useActionState(action, { error: null });
  const [state, dispatch, pending] = useActionState<FormState, FormData>(async (prev, form) => {
    const result = await action(prev, form);
    if (!result.error) onSuccess?.(form, result);
    return result;
  }, posted);
  const [by, recordSubmitter] = useSubmitter();

  // `pending` alone misses a second submit in the same tick, before the pending render; the guard does not.
  const startSend = useSendGuard(pending, state);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!startSend((e.nativeEvent as SubmitEvent).submitter)) return;
    const submitter = recordSubmitter(e);
    const data = new FormData(e.currentTarget, submitter);
    startTransition(() => dispatch(data));
  };

  const feedback = useMemo(() => ({ pending, by, result: state, ok: !state.error }), [pending, by, state]);
  return { state, pending, feedback, formProps: { action: postAction, onSubmit, "aria-busy": pending || undefined } };
}
