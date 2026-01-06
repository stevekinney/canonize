import { isFalsyForNull } from '../utilities/parsers.js';

/**
 * Coerce falsy values to null
 */
export function coerceToNull(value: unknown): null {
  // Already null
  if (value === null) return null;

  // Check if value is falsy for null coercion
  if (isFalsyForNull(value)) return null;

  // Non-falsy value → throw
  throw new Error('Cannot coerce non-falsy value to null');
}
