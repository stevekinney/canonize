import * as z from 'zod';

import { canBeCircular, CircularTracker, throwCircular } from '../utilities/circular.js';
import { tryParseCSV, tryParseJSON } from '../utilities/parsers.js';
import { isArrayLike, isPlainObject } from '../utilities/type-detection.js';

/**
 * Coerce value to array with element type coercion
 */
export function coerceToArray(
  value: unknown,
  _elementSchema: z.ZodTypeAny,
  coerceElement: (index: number, v: unknown, tracker: CircularTracker) => unknown,
  tracker = new CircularTracker(),
): unknown[] {
  // null → empty array
  if (value === null) return [];

  // Check circular reference
  if (canBeCircular(value) && tracker.has(value)) {
    throwCircular();
  }

  // Already an array
  if (Array.isArray(value)) {
    tracker.add(value);
    // Use for loop to preserve sparse arrays (holes)
    const result: unknown[] = [];
    for (let i = 0; i < value.length; i++) {
      if (i in value) {
        // Check for circular reference before coercing element
        if (canBeCircular(value[i]) && tracker.has(value[i])) {
          throwCircular();
        }
        result[i] = coerceElement(i, value[i], tracker);
      }
      // Leave holes as undefined (sparse)
    }
    return result;
  }

  // Mark as seen
  if (canBeCircular(value)) {
    tracker.add(value);
  }

  // String: try JSON, CSV, or single value
  if (typeof value === 'string') {
    const trimmed = value.trim();

    // Empty string → empty array
    if (trimmed === '') return [];

    // Try JSON parsing
    const json = tryParseJSON(trimmed);
    if (Array.isArray(json)) {
      return json.map((v, index) => coerceElement(index, v, tracker));
    }

    // Try CSV
    const csv = tryParseCSV(trimmed);
    if (csv) {
      return csv.map((v, index) => coerceElement(index, v, tracker));
    }

    // Single value
    return [coerceElement(0, trimmed, tracker)];
  }

  // Set → array
  if (value instanceof Set) {
    return Array.from(value).map((v, index) => coerceElement(index, v, tracker));
  }

  // Map → array of values
  if (value instanceof Map) {
    return Array.from(value.values()).map((v, index) => coerceElement(index, v, tracker));
  }

  // TypedArray → array
  if (ArrayBuffer.isView(value)) {
    return Array.from(value as any).map((v, index) => coerceElement(index, v, tracker));
  }

  // Array-like object → array
  if (isArrayLike(value)) {
    const obj = value as any;
    const length = obj.length;
    const result: unknown[] = [];
    for (let i = 0; i < length; i++) {
      if (i in obj) {
        result[i] = coerceElement(i, obj[i], tracker);
      }
      // Leave holes as undefined (sparse)
    }
    return result;
  }

  // Plain object → array of values
  if (isPlainObject(value)) {
    const values = Object.values(value);
    return values.map((v, index) => coerceElement(index, v, tracker));
  }

  // Single value → array with one element
  return [coerceElement(0, value, tracker)];
}
