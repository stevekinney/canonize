import * as z from 'zod';

import { canBeCircular, CircularTracker, throwCircular } from '../utilities/circular.js';
import { tryParseJSON } from '../utilities/parsers.js';
import { isPlainObject } from '../utilities/type-detection.js';

/**
 * Coerce value to record (Record<K, V>) with value type coercion
 */
export function coerceToRecord(
  value: unknown,
  valueSchema: z.ZodTypeAny,
  coerceValue: (key: string, v: unknown, tracker: CircularTracker) => unknown,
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
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      // Check for circular reference before coercing value
      if (canBeCircular(val) && tracker.has(val)) {
        throwCircular();
      }
      result[key] = coerceValue(key, val, tracker);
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
      return coerceToRecord(json, valueSchema, coerceValue, tracker);
    }

    throw new Error('Cannot convert string to record');
  }

  // Array → record
  if (Array.isArray(value)) {
    // Empty array → empty record
    if (value.length === 0) return {};

    // Check if all elements are [key, value] pairs
    if (value.every((item) => Array.isArray(item) && item.length === 2)) {
      const result: Record<string, unknown> = {};
      for (const [key, val] of value) {
        // Check for circular reference before coercing value
        if (canBeCircular(val) && tracker.has(val)) {
          throwCircular();
        }
        result[String(key)] = coerceValue(String(key), val, tracker);
      }
      return result;
    }

    // Convert array to record with numeric keys
    const result: Record<string, unknown> = {};
    value.forEach((val, index) => {
      // Check for circular reference before coercing value
      if (canBeCircular(val) && tracker.has(val)) {
        throwCircular();
      }
      result[String(index)] = coerceValue(String(index), val, tracker);
    });
    return result;
  }

  // Map → record
  if (value instanceof Map) {
    const result: Record<string, unknown> = {};
    for (const [key, val] of value.entries()) {
      // Check for circular reference before coercing value
      if (canBeCircular(val) && tracker.has(val)) {
        throwCircular();
      }
      result[String(key)] = coerceValue(String(key), val, tracker);
    }
    return result;
  }

  // Set → record with numeric indices
  if (value instanceof Set) {
    const result: Record<string, unknown> = {};
    let index = 0;
    for (const val of value) {
      // Check for circular reference before coercing value
      if (canBeCircular(val) && tracker.has(val)) {
        throwCircular();
      }
      result[String(index)] = coerceValue(String(index), val, tracker);
      index++;
    }
    return result;
  }

  // null/undefined → empty record
  if (value === null || value === undefined) return {};

  // Other object types → try to enumerate
  if (typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(value)) {
      const val = (value as any)[key];
      // Check for circular reference before coercing value
      if (canBeCircular(val) && tracker.has(val)) {
        throwCircular();
      }
      result[key] = coerceValue(key, val, tracker);
    }
    return result;
  }

  throw new Error('Cannot convert primitive to record');
}
