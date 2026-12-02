/**
 * Escapes special RegExp characters in user-supplied search strings
 * to prevent ReDoS attacks and malformed regex errors.
 */
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
