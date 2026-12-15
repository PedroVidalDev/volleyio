import { ApiError } from '@/services/client';

export type FieldErrors = Record<string, string>;

/** Splits an API failure into a general message and per-field validation messages. */
export function describeApiError(error: unknown): { message: string; fields: FieldErrors } {
  if (!(error instanceof ApiError)) return { message: 'Algo deu errado. Tente novamente.', fields: {} };
  const fields: FieldErrors = {};
  for (const issue of error.issues) fields[issue.path] ??= issue.message;
  return { message: error.issues.length > 0 ? '' : error.message, fields };
}
