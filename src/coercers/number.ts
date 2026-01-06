import { tryParseJSON, tryParseNumber } from '../utilities/parsers.js';
import { extractPrimitiveValue } from '../utilities/special-methods.js';

/**
 * Coerce any value to number
 */
export function coerceToNumber(value: unknown): number {
  // Already a number
  if (typeof value === 'number') return value;

  // Functions and Symbols → NaN (avoid recursion and throws)
  if (typeof value === 'function') return NaN;
  if (typeof value === 'symbol') return NaN;

  // null → 0
  if (value === null) return 0;

  // undefined → NaN
  if (value === undefined) return NaN;

  // Boolean
  if (typeof value === 'boolean') return value ? 1 : 0;

  // BigInt
  if (typeof value === 'bigint') {
    // Convert to number, may lose precision for large values
    return Number(value);
  }

  // String
  if (typeof value === 'string') {
    const trimmed = value.trim();

    // Empty string → 0 (matches JavaScript Number('') behavior)
    if (trimmed === '') return 0;

    // "NaN" → NaN
    if (trimmed.toLowerCase() === 'nan') return NaN;

    // "Infinity" → Infinity
    if (trimmed === 'Infinity') return Infinity;
    if (trimmed === '-Infinity') return -Infinity;

    // Try parsing special formats (hex, octal, binary)
    const parsed = tryParseNumber(trimmed);
    if (parsed !== null) return parsed;

    // Try JSON parsing
    const json = tryParseJSON(trimmed);
    if (typeof json === 'number') return json;

    // Non-numeric string → NaN (matches JavaScript Number('abc') behavior)
    return NaN;
  }

  // Array
  if (Array.isArray(value)) {
    // Empty array → 0 (matches JavaScript Number([]) behavior)
    if (value.length === 0) return 0;

    // Single element → coerce that element
    if (value.length === 1) return coerceToNumber(value[0]);

    // Multiple elements → first element (JavaScript coerces to string first, then NaN)
    return coerceToNumber(value[0]);
  }

  // Date
  if (value instanceof Date) {
    return value.getTime();
  }

  // Try special methods
  const extracted = extractPrimitiveValue(value, 'number');
  if (typeof extracted === 'number') return extracted;
  if (typeof extracted !== 'object' || extracted === null) {
    return coerceToNumber(extracted);
  }

  // Object → NaN
  return NaN;
}

/**
 * Coerce value to integer (truncate decimal)
 */
export function coerceToInteger(value: unknown): number {
  const num = coerceToNumber(value);

  // NaN, Infinity stay as is
  if (!isFinite(num)) return num;

  // Truncate to integer
  const truncated = Math.trunc(num);

  // Clamp to MAX_SAFE_INTEGER range (Zod v4's z.int() requires safe integers)
  if (truncated > Number.MAX_SAFE_INTEGER) return Number.MAX_SAFE_INTEGER;
  if (truncated < Number.MIN_SAFE_INTEGER) return Number.MIN_SAFE_INTEGER;

  // Handle -0 (convert to +0)
  if (Object.is(truncated, -0)) return 0;

  return truncated;
}

/**
 * Coerce value to int32 (with wrapping)
 */
export function coerceToInt32(value: unknown): number {
  const num = coerceToNumber(value);

  // Use bitwise OR to convert to int32 with wrapping
  return num | 0;
}
