import { HttpErrorResponse } from '@angular/common/http';

/** Turn a Laravel error response into one readable line. */
export function errorMessage(err: HttpErrorResponse): string {
  const errors = err.error?.errors as Record<string, string[]> | undefined;
  if (errors) return Object.values(errors).flat().join(' ');
  return err.error?.message ?? 'Something went wrong. Please try again.';
}
