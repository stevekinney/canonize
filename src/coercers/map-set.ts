import * as z from 'zod';

import { canBeCircular, CircularTracker, throwCircular } from '../utilities/circular.js';
import { tryParseCSV, tryParseJSON } from '../utilities/parsers.js';
import { isPlainObject } from '../utilities/type-detection.js';

/**
 * Coerce value to Map with key and value type coercion
 */
export function coerceToMap(
  value: unknown,
  keySchema: z.ZodTypeAny,
  valueSchema: z.ZodTypeAny,
  coerceKey: (v: unknown, tracker: CircularTracker) => unknown,
  coerceValue: (v: unknown, tracker: CircularTracker) => unknown,
  tracker = new CircularTracker(),
): Map<unknown, unknown> {
  // Check circular reference
  if (canBeCircular(value) && tracker.has(value)) {
    throwCircular();
  }

  // Mark as seen
  if (canBeCircular(value)) {
    tracker.add(value);
  }

  // Already a Map
  if (value instanceof Map) {
    const result = new Map();
    for (const [k, v] of value.entries()) {
      result.set(coerceKey(k, tracker), coerceValue(v, tracker));
    }
    return result;
  }

  // Object → Map
  if (isPlainObject(value)) {
    const result = new Map();
    for (const [k, v] of Object.entries(value)) {
      result.set(coerceKey(k, tracker), coerceValue(v, tracker));
    }
    return result;
  }

  // Array of [key, value] pairs → Map
  if (Array.isArray(value)) {
    if (value.every((item) => Array.isArray(item) && item.length === 2)) {
      const result = new Map();
      for (const [k, v] of value) {
        result.set(coerceKey(k, tracker), coerceValue(v, tracker));
      }
      return result;
    }

    throw new Error('Cannot convert non-pair array to Map');
  }

  if (typeof value === 'string')
    return coerceMapFromString(
      value,
      keySchema,
      valueSchema,
      coerceKey,
      coerceValue,
      tracker,
    );

  throw new Error('Cannot convert value to Map');
}

/**
 * Coerce value to Set with element type coercion
 */
export function coerceToSet(
  value: unknown,
  elementSchema: z.ZodTypeAny,
  coerceElement: (v: unknown, tracker: CircularTracker) => unknown,
  tracker = new CircularTracker(),
): Set<unknown> {
  // Check circular reference
  if (canBeCircular(value) && tracker.has(value)) {
    throwCircular();
  }

  // Mark as seen
  if (canBeCircular(value)) {
    tracker.add(value);
  }

  // Already a Set
  if (value instanceof Set) {
    const result = new Set();
    for (const item of value) {
      result.add(coerceElement(item, tracker));
    }
    return result;
  }

  // Array → Set (with deduplication)
  if (Array.isArray(value)) {
    const result = new Set();
    for (const item of value) {
      result.add(coerceElement(item, tracker));
    }
    return result;
  }

  if (typeof value === 'string')
    return coerceSetFromString(value, elementSchema, coerceElement, tracker);

  // Object values → Set
  if (isPlainObject(value)) {
    const result = new Set();
    for (const val of Object.values(value)) {
      result.add(coerceElement(val, tracker));
    }
    return result;
  }

  throw new Error('Cannot convert value to Set');
}

function coerceMapFromString(
  raw: string,
  keySchema: z.ZodTypeAny,
  valueSchema: z.ZodTypeAny,
  coerceKey: (v: unknown, tracker: CircularTracker) => unknown,
  coerceValue: (v: unknown, tracker: CircularTracker) => unknown,
  tracker: CircularTracker,
): Map<unknown, unknown> {
  const json = tryParseJSON(raw);
  if (json === null) {
    throw new Error('Cannot convert string to Map');
  }
  return coerceToMap(json, keySchema, valueSchema, coerceKey, coerceValue, tracker);
}

function coerceSetFromString(
  raw: string,
  elementSchema: z.ZodTypeAny,
  coerceElement: (v: unknown, tracker: CircularTracker) => unknown,
  tracker: CircularTracker,
): Set<unknown> {
  const trimmed = raw.trim();

  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    const json = tryParseJSON(trimmed);
    if (!Array.isArray(json)) {
      throw new Error('Cannot convert string to Set');
    }
    return coerceToSet(json, elementSchema, coerceElement, tracker);
  }

  const csv = tryParseCSV(trimmed);
  if (csv) {
    const result = new Set();
    for (const item of csv) {
      result.add(coerceElement(item, tracker));
    }
    return result;
  }

  throw new Error('Cannot convert string to Set');
}
