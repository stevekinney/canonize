import * as z from 'zod';

import { canBeCircular, CircularTracker, throwCircular } from '../utilities/circular.js';
import { tryParseCSV, tryParseJSON } from '../utilities/parsers.js';
import { isArrayLike } from '../utilities/type-detection.js';

/**
 * Coerce value to tuple with element-specific type coercion
 */
export function coerceToTuple(
  value: unknown,
  items: z.ZodTypeAny[],
  coerceElement: (index: number, v: unknown, tracker: CircularTracker) => unknown,
  tracker = new CircularTracker(),
): unknown[] {
  // Check circular reference
  if (canBeCircular(value) && tracker.has(value)) {
    throwCircular();
  }

  // Already an array
  if (Array.isArray(value)) {
    tracker.add(value);
    const result: unknown[] = [];
    for (let i = 0; i < items.length; i++) {
      if (i < value.length) {
        result.push(coerceElement(i, value[i], tracker));
      } else {
        // Missing element, will be caught by Zod validation
        result.push(undefined);
      }
    }
    return result;
  }

  // Mark as seen
  if (canBeCircular(value)) {
    tracker.add(value);
  }

  // String: try JSON or CSV
  if (typeof value === 'string') {
    const trimmed = value.trim();

    // Empty string or 'null' -> empty tuple
    if (trimmed === '' || trimmed === 'null') {
      const result: unknown[] = [];
      for (let i = 0; i < items.length; i++) {
        result.push(undefined);
      }
      return result;
    }

    // Try JSON parsing
    const json = tryParseJSON(trimmed);
    if (Array.isArray(json)) {
      return coerceToTuple(json, items, coerceElement, tracker);
    }

    // Try CSV
    const csv = tryParseCSV(trimmed);
    if (csv) {
      return coerceToTuple(csv, items, coerceElement, tracker);
    }

    throw new Error('Cannot convert non-array string to tuple');
  }

  // null -> empty tuple
  if (value === null) {
    const result: unknown[] = [];
    for (let i = 0; i < items.length; i++) {
      result.push(undefined);
    }
    return result;
  }

  // Plain object (with or without length property)
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const obj = value as any;

    // Check if it's array-like (has length property)
    if (isArrayLike(value)) {
      const result: unknown[] = [];
      for (let i = 0; i < items.length; i++) {
        if (i in obj) {
          result.push(coerceElement(i, obj[i], tracker));
        } else {
          result.push(undefined);
        }
      }
      return result;
    }

    // Check if it has numeric keys matching tuple indices
    let hasNumericKeys = false;
    for (let i = 0; i < items.length; i++) {
      if (i in obj) {
        hasNumericKeys = true;
        break;
      }
    }

    if (hasNumericKeys)
      return items.map((_, i) =>
        i in obj ? coerceElement(i, obj[i], tracker) : undefined,
      );
  }

  throw new Error('Cannot convert non-array to tuple');
}
