import { tryParseJSON } from '../utilities/parsers.js';
import { extractPrimitiveValue } from '../utilities/special-methods.js';

/**
 * Coerce any value to BigInt
 */
export function coerceToBigInt(value: unknown): bigint {
  // Already a BigInt
  if (typeof value === 'bigint') return value;

  // Function/Symbol cannot be coerced to BigInt
  if (typeof value === 'function') {
    throw new Error('Cannot convert function to BigInt');
  }
  if (typeof value === 'symbol') {
    throw new Error('Cannot convert symbol to BigInt');
  }

  // Number
  if (typeof value === 'number') {
    // NaN, Infinity not allowed
    if (!isFinite(value)) {
      throw new Error('Cannot convert NaN or Infinity to BigInt');
    }

    // Truncate to integer
    return BigInt(Math.trunc(value));
  }

  // Boolean
  if (typeof value === 'boolean') return value ? 1n : 0n;

  // String
  if (typeof value === 'string') {
    const trimmed = value.trim();

    // Empty string → 0n
    if (trimmed === '') return 0n;

    // Try parsing as BigInt
    try {
      return BigInt(trimmed);
    } catch {
      // Try JSON parsing
      const json = tryParseJSON(trimmed);
      if (json !== null) {
        return coerceToBigInt(json);
      }

      throw new Error(`Cannot convert "${trimmed}" to BigInt`);
    }
  }

  // Array
  if (Array.isArray(value)) {
    // Empty array → 0n
    if (value.length === 0) return 0n;

    // Single or multiple elements → coerce first element
    return coerceToBigInt(value[0]);
  }

  // null/undefined
  if (value === null) return 0n;
  if (value === undefined) {
    throw new Error('Cannot convert undefined to BigInt');
  }

  // Try special methods
  const extracted = extractPrimitiveValue(value, 'number');
  if (typeof extracted === 'bigint') return extracted;
  if (typeof extracted !== 'object' || extracted === null) {
    return coerceToBigInt(extracted);
  }

  throw new Error('Cannot convert object to BigInt');
}
