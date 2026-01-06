import * as z from 'zod';

import { canBeCircular, CircularTracker, throwCircular } from '../utilities/circular.js';
import { tryParseJSON } from '../utilities/parsers.js';
import { extractPrimitiveValue } from '../utilities/special-methods.js';
import { isPlainObject } from '../utilities/type-detection.js';

/**
 * Coerce value to object with property type coercion
 */
export function coerceToObject(
  value: unknown,
  shape: z.ZodRawShape,
  coerceProperty: (key: string, v: unknown, tracker: CircularTracker) => unknown,
  tracker = new CircularTracker(),
): Record<string, unknown> {
  // Check circular reference
  if (canBeCircular(value) && tracker.has(value)) {
    throwCircular();
  }

  // Mark as seen
  if (canBeCircular(value)) {
    tracker.add(value);
  }

  // Already a plain object
  if (isPlainObject(value)) {
    // Try special methods (toJSON, etc.) for plain objects
    const extracted = extractPrimitiveValue(value, 'default');
    if (extracted !== value) {
      // Special method returned something different, try coercing that
      return coerceToObject(extracted, shape, coerceProperty, tracker);
    }

    // Process as normal object
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      result[key] = coerceProperty(key, val, tracker);
    }
    return result;
  }

  // String: try JSON parsing
  if (typeof value === 'string') {
    const trimmed = value.trim();

    // Empty string → empty object
    if (trimmed === '') return {};

    // Try JSON parsing
    const json = tryParseJSON(trimmed);
    if (isPlainObject(json)) {
      return coerceToObject(json, shape, coerceProperty, tracker);
    }

    // Can't convert string to object
    throw new Error('Cannot convert string to object');
  }

  // Array → object (check before other object types to avoid toString coercion)
  if (Array.isArray(value)) {
    // Empty array → empty object
    if (value.length === 0) return {};

    // Array of [key, value] pairs → object
    if (value.every((item) => Array.isArray(item) && item.length === 2)) {
      const result: Record<string, unknown> = {};
      for (const [key, val] of value) {
        const keyStr = String(key);
        result[keyStr] = coerceProperty(keyStr, val, tracker);
      }
      return result;
    }

    // Convert to object with numeric keys
    const result: Record<string, unknown> = {};
    value.forEach((val, i) => {
      const key = String(i);
      result[key] = coerceProperty(key, val, tracker);
    });
    return result;
  }

  // Map → object
  if (value instanceof Map) {
    const result: Record<string, unknown> = {};
    for (const [key, val] of value.entries()) {
      const keyStr = String(key);
      result[keyStr] = coerceProperty(keyStr, val, tracker);
    }
    return result;
  }

  // Set → object with numeric indices
  if (value instanceof Set) {
    const result: Record<string, unknown> = {};
    let index = 0;
    for (const val of value) {
      const key = String(index);
      result[key] = coerceProperty(key, val, tracker);
      index++;
    }
    return result;
  }

  // null/undefined → empty object
  if (value === null || value === undefined) return {};

  // Other object types (Date, RegExp, etc.) → can't convert
  if (typeof value === 'object') {
    // Try to convert to plain object by enumerating properties
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(value)) {
      result[key] = coerceProperty(key, (value as any)[key], tracker);
    }
    return result;
  }

  throw new Error('Cannot convert primitive to object');
}
