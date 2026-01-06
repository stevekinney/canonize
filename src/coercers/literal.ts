import { isFalsyForNull, normalizeString } from '../utilities/parsers.js';
import { coerceToBigInt } from './bigint.js';
import { coerceToBoolean } from './boolean.js';
import { coerceToNumber } from './number.js';
import { coerceToString } from './string.js';

/**
 * Coerce value to literal (with type-specific coercion)
 */
export function coerceToLiteral(value: unknown, literalValue: any): any {
  // Exact match
  if (value === literalValue) return literalValue;

  // String literals: case-insensitive, whitespace-trimmed
  if (typeof literalValue === 'string') {
    // Special case: null coerces to empty string literal
    if (literalValue === '' && value === null) {
      return literalValue;
    }
    const coerced = coerceToString(value);
    if (normalizeString(coerced) === normalizeString(literalValue)) {
      return literalValue;
    }
  }

  // Number literals: try coercing to number
  if (typeof literalValue === 'number') {
    const coerced = coerceToNumber(value);
    const matchesNumber =
      coerced === literalValue || (isNaN(coerced) && isNaN(literalValue));
    const matchesSignedZero = Object.is(coerced, literalValue);
    if (matchesNumber || matchesSignedZero) {
      return literalValue;
    }
  }

  // Boolean literals: try coercing to boolean
  if (typeof literalValue === 'boolean') {
    const coerced = coerceToBoolean(value);
    if (coerced === literalValue) {
      return literalValue;
    }
  }

  // BigInt literals: try coercing to bigint
  if (typeof literalValue === 'bigint') {
    try {
      const coerced = coerceToBigInt(value);
      if (coerced === literalValue) {
        return literalValue;
      }
    } catch {
      // Can't coerce to bigint
    }
  }

  // Null literal: use falsy check
  if (literalValue === null) {
    if (isFalsyForNull(value)) {
      return null;
    }
  }

  throw new Error(`Cannot coerce value to literal ${literalValue}`);
}
