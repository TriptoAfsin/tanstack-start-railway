import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Messages we write ourselves are sentences; framework internals ("Invariant failed", fetch errors) are not. */
const INTERNAL = /^(invariant failed|failed to fetch|networkerror|load failed|unexpected token)/i

export function errorMessage(error: unknown) {
  if (error instanceof Error && error.message && !INTERNAL.test(error.message)) return error.message
  return 'The server didn’t answer. Try again in a moment.'
}

/** Validates a form against a zod schema: either the parsed data or one message per field. */
export function parseForm<S extends { safeParse: (v: unknown) => any }>(
  schema: S,
  form: HTMLFormElement,
):
  | { ok: true; data: ReturnType<S['safeParse']> extends { success: true; data: infer D } ? D : never; values: Record<string, string> }
  | { ok: false; errors: Record<string, string> } {
  const values = Object.fromEntries(Array.from(new FormData(form), ([k, v]) => [k, String(v)]))
  const result = schema.safeParse(values)
  if (result.success) return { ok: true, data: result.data, values }
  const errors: Record<string, string> = {}
  for (const issue of result.error.issues as { path: PropertyKey[]; message: string }[]) {
    const key = String(issue.path[0])
    errors[key] ??= issue.message
  }
  return { ok: false, errors }
}
