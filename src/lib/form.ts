import type { FormState } from "./types";

export const text = (form: FormData, name: string, max = 3000) => String(form.get(name) ?? "").trim().slice(0, max);
export const checked = (form: FormData, name: string) => form.get(name) === "on";
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export const isUuid = (value: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

/** Messages raised on purpose by the database (P0001) are safe to show. Anything else is logged. */
export function dbError(error: { code?: string; message: string }): FormState {
  if (error.code === "P0001") return { error: `${error.message}.` };
  console.error("Database error", error.code, error.message);
  return { error: "Something went wrong and nothing was saved. Please try again." };
}
