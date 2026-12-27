"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import type { FormState } from "@/lib/types";

const MAX_FILE = 4 * 1024 * 1024;
type FormButton = { label: string; value?: string; tone?: "primary" | "plain" | "danger" };

/** A form that calls a server action, keeps what was typed if it fails, and shows the result. */
export function ActionForm({ action, buttons, children, className = "form", resetOnSuccess = false }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  buttons: FormButton[];
  children?: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, dispatch, pending] = useActionState(action, {});
  const [tooBig, setTooBig] = useState(false);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      action={dispatch}
      className={className}
      onSubmit={(event) => {
        // Handled here because React clears the fields after a plain form action.
        event.preventDefault();
        const form = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
        // Checked before sending, because the server refuses a larger request without a helpful message.
        const big = [...form.values()].some((v) => v instanceof File && v.size > MAX_FILE);
        setTooBig(big);
        if (big) return;
        startTransition(() => dispatch(form));
      }}
    >
      {children}
      <div className="form-actions">
        {buttons.map((b) => (
          <button key={b.label} type="submit" name="intent" value={b.value ?? ""} disabled={pending} className={`btn btn-${b.tone ?? "primary"}`}>
            {b.label}
          </button>
        ))}
      </div>
      <p className={`form-message ${tooBig || state.error ? "is-error" : "is-ok"}`} role="status">
        {tooBig ? "That file is larger than 4 MB. Choose a smaller one." : pending ? "Working…" : (state.error ?? state.ok ?? "")}
      </p>
    </form>
  );
}
