/**
 * Coerce value to NaN (only accepts values that should be NaN)
 */
export function coerceToNaN(value: unknown): number {
  // Already NaN
  if (typeof value === 'number' && isNaN(value)) return NaN;

  // undefined → NaN
  if (value === undefined) return NaN;

  // Functions and Symbols → NaN (align with Number(fn) => NaN; Number(symbol) throws, treat as NaN)
  if (typeof value === 'function') return NaN;
  if (typeof value === 'symbol') return NaN;

  // String "NaN" or "nan"
  if (typeof value === 'string') {
    const trimmed = value.trim().toLowerCase();
    if (trimmed === 'nan') return NaN;

    // Try parsing as number, if it results in NaN, return NaN
    const num = Number(trimmed);
    if (isNaN(num)) return NaN;

    // Valid number → throw
    throw new Error('Cannot coerce valid number to NaN');
  }

  // Array/object → try converting to number, if NaN return NaN
  if (Array.isArray(value) || typeof value === 'object') {
    const num = Number(value as any);
    if (isNaN(num)) return NaN;

    throw new Error('Cannot coerce valid value to NaN');
  }

  // Actual number (not NaN) → throw
  throw new Error('Cannot coerce valid value to NaN');
}
