import { canBeCircular, CircularTracker, throwCircular } from '../utilities/circular.js';
import { extractPrimitiveValue } from '../utilities/special-methods.js';
import { isPlainObject } from '../utilities/type-detection.js';

/**
 * Coerce any value to string
 */
export function coerceToString(value: unknown, tracker = new CircularTracker()): string {
  // Check circular reference
  if (canBeCircular(value) && tracker.has(value)) {
    throwCircular();
  }

  // Already a string
  if (typeof value === 'string') return value;

  // null/undefined → empty string
  if (value === null) return '';
  if (value === undefined) return '';

  // Skip extractPrimitiveValue for collections we handle specially
  const skipExtract =
    Array.isArray(value) ||
    value instanceof Set ||
    value instanceof Map ||
    ArrayBuffer.isView(value);

  // Try special methods first (but not for collections)
  if (!skipExtract) {
    const extracted = extractPrimitiveValue(value, 'string');
    if (typeof extracted === 'string') return extracted;
    if (typeof extracted !== 'object' || extracted === null) {
      return String(extracted);
    }
    // If extracted is an object (e.g., toJSON returned an object), recursively coerce it
    if (extracted !== value) {
      return coerceToString(extracted, tracker);
    }
  }

  // Mark as seen for circular tracking
  if (canBeCircular(value)) {
    tracker.add(value);
  }

  // BigInt
  if (typeof value === 'bigint') return (value as any).toString();

  // Symbol
  if (typeof value === 'symbol') return (value as any).toString();

  // Function
  if (typeof value === 'function') return value.toString();

  // RegExp
  if (value instanceof RegExp) return value.toString();

  // Error
  if (value instanceof Error) return value.message || value.toString();

  // Array - JOIN WITH COMMA AND SPACE
  if (Array.isArray(value)) {
    // Check if array has custom toString method
    if (value.toString !== Array.prototype.toString) {
      return value.toString();
    }

    return value
      .map((v) => {
        // For nested arrays, use JSON representation to preserve structure
        if (Array.isArray(v)) {
          return JSON.stringify(v).replace(/,/g, ', ');
        }
        // For nested objects (not Date/RegExp/Error), use String() to get "[object Object]"
        if (
          typeof v === 'object' &&
          v !== null &&
          !(v instanceof Date) &&
          !(v instanceof RegExp) &&
          !(v instanceof Error)
        ) {
          return String(v);
        }
        return coerceToString(v, tracker);
      })
      .join(', ');
  }

  // Map - JOIN WITH COMMA AND SPACE
  if (value instanceof Map) {
    const entries = Array.from(value.entries());
    return entries
      .map(([k, v]) => `${coerceToString(k, tracker)}: ${coerceToString(v, tracker)}`)
      .join(', ');
  }

  // Set - JOIN WITH COMMA AND SPACE
  if (value instanceof Set) {
    return Array.from(value)
      .map((v) => coerceToString(v, tracker))
      .join(', ');
  }

  // TypedArrays - JOIN WITH COMMA AND SPACE
  if (ArrayBuffer.isView(value)) {
    return Array.from(value as any).join(', ');
  }

  // Plain object - JOIN WITH COMMA AND SPACE
  return isPlainObject(value) ? formatPlainObject(value, tracker) : String(value);
}

function formatPlainObject(
  value: Record<string, unknown>,
  tracker: CircularTracker,
): string {
  return Object.entries(value)
    .filter(([_, v]) => v !== null && v !== undefined && v !== '')
    .map(([k, v]) => {
      if (typeof v === 'object' && v !== null && tracker.has(v)) {
        throwCircular();
      }
      if (
        typeof v === 'object' &&
        v !== null &&
        !(v instanceof Date) &&
        !(v instanceof RegExp) &&
        !(v instanceof Error)
      ) {
        return `${k}: ${String(v)}`;
      }
      return `${k}: ${coerceToString(v, tracker)}`;
    })
    .join(', ');
}
