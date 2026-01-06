import { FALSY_STRINGS, TRUTHY_STRINGS } from '../constants.js';
import { normalizeString } from '../utilities/parsers.js';
import { extractPrimitiveValue } from '../utilities/special-methods.js';

/**
 * Coerce any value to boolean
 */
export function coerceToBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'function' || typeof value === 'symbol') {
    return true;
  }

  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === 'number') {
    if (value === 0 || Object.is(value, -0) || isNaN(value)) {
      return false;
    }
    return true;
  }

  if (typeof value === 'bigint') {
    return value !== 0n;
  }

  if (typeof value === 'string') {
    const normalized = normalizeString(value);
    if (normalized === '') {
      return false;
    }
    if (TRUTHY_STRINGS.includes(normalized)) {
      return true;
    }
    if (FALSY_STRINGS.includes(normalized)) {
      return false;
    }
    throw new Error(`Cannot coerce string "${value}" to boolean`);
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return false;
    }
    if (value.length === 1) {
      return coerceToBoolean(value[0]);
    }
    return true;
  }

  const extracted = extractPrimitiveValue(value, 'default');
  if (typeof extracted === 'boolean') {
    return extracted;
  }
  if (typeof extracted !== 'object' || extracted === null) {
    return coerceToBoolean(extracted);
  }
  return Object.keys(value as Record<string, unknown>).length > 0;
}
