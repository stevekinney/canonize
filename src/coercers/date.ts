import { tryParseJSON } from '../utilities/parsers.js';
import { extractDateValue } from '../utilities/special-methods.js';
import { coerceToNumber } from './number.js';

/**
 * Coerce any value to Date
 */
export function coerceToDate(value: unknown): Date {
  // Already a Date
  if (value instanceof Date) return value;

  // Try special date methods (getTime, toISOString)
  const extracted = extractDateValue(value);
  if (extracted) return extracted;

  // Number: treat as timestamp (milliseconds)
  if (typeof value === 'number') {
    return new Date(value);
  }

  // BigInt: treat as timestamp
  if (typeof value === 'bigint') {
    return new Date(Number(value));
  }

  // String: try parsing
  if (typeof value === 'string') {
    const trimmed = value.trim();

    // Empty string → Invalid Date
    if (trimmed === '') return new Date(NaN);

    // Try ISO 8601, RFC 2822, etc.
    const parsed = new Date(trimmed);
    if (!isNaN(parsed.getTime())) return parsed;

    // Try parsing as number (unix timestamp)
    const num = Number(trimmed);
    if (!isNaN(num)) {
      // If < 10000000000, might be seconds instead of milliseconds
      if (num < 10000000000 && num > 0) {
        return new Date(num * 1000);
      }
      return new Date(num);
    }

    // Try JSON parsing
    const json = tryParseJSON(trimmed);
    if (json !== null) {
      return coerceToDate(json);
    }

    return new Date(NaN);
  }

  // Array: try [year, month, day, hour, minute, second, ms]
  if (Array.isArray(value)) {
    if (value.length === 0) return new Date(NaN);

    // Single element: timestamp (but not if it's a nested array)
    if (value.length === 1) {
      if (Array.isArray(value[0])) {
        // Nested array - can't coerce
        return new Date(NaN);
      }
      return coerceToDate(value[0]);
    }

    // Multiple elements: date components
    const parts = value.map(coerceToNumber);
    const [year, month = 0, day = 1, hour = 0, minute = 0, second = 0, ms = 0] = parts;

    return new Date(year as number, month, day, hour, minute, second, ms);
  }

  // Object: look for timestamp, year/month/day properties
  if (typeof value === 'object' && value !== null) {
    const obj = value as any;

    // Check for timestamp property
    if ('timestamp' in obj) {
      return coerceToDate(obj.timestamp);
    }

    // Check for year/month/day properties
    if ('year' in obj) {
      // Month is required when year is present (month is 1-indexed in object form)
      if (!('month' in obj)) {
        return new Date(NaN);
      }

      const year = coerceToNumber(obj.year);
      // Month is 1-indexed in object, but Date constructor expects 0-indexed
      const month = coerceToNumber(obj.month) - 1;
      const day = 'day' in obj ? coerceToNumber(obj.day) : 1;
      const hour = 'hour' in obj ? coerceToNumber(obj.hour) : 0;
      const minute = 'minute' in obj ? coerceToNumber(obj.minute) : 0;
      const second = 'second' in obj ? coerceToNumber(obj.second) : 0;
      const ms = 'millisecond' in obj ? coerceToNumber(obj.millisecond) : 0;

      return new Date(year, month, day, hour, minute, second, ms);
    }

    // Check for 'date' string property
    if ('date' in obj && typeof obj.date === 'string') {
      return coerceToDate(obj.date);
    }
  }

  // Try coercing to number as fallback
  const num = coerceToNumber(value);
  if (!isNaN(num)) {
    return new Date(num);
  }

  // If number coercion failed, try string coercion (for objects with toString)
  if (typeof value === 'object' && value !== null) {
    const obj = value as any;
    if (typeof obj.toString === 'function') {
      try {
        const str = obj.toString();
        if (str && str !== '[object Object]') {
          return coerceToDate(str);
        }
      } catch {
        // Continue to fallback
      }
    }
  }

  return new Date(NaN);
}
