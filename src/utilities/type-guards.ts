/**
 * Consolidated type guards used across the codebase.
 */

// Built-in constructors we consider as non-plain objects
const reservedBuiltIns = [
  Date,
  RegExp,
  Map,
  Set,
  WeakMap,
  WeakSet,
  Promise,
  ArrayBuffer,
  DataView,
  Blob,
  // File is not available in all environments; guard its existence
  typeof File !== 'undefined' ? File : undefined,
] as const;

export function instanceOf(
  value: unknown,
  constructor: new (...args: unknown[]) => unknown,
): boolean {
  return typeof constructor === 'function' && value instanceof constructor;
}

export function isBuiltIn(value: object): boolean {
  return reservedBuiltIns.some((builtIn) => builtIn && value instanceof builtIn);
}

export function isError<T extends ErrorConstructor>(
  value: unknown,
  errorType = Error as T,
): value is InstanceType<T> {
  return value instanceof errorType;
}

/** Value is an object and not null. */
export function isObject(value: unknown): value is object {
  return value !== null && typeof value === 'object';
}

/** Object-like (object or function, not null). */
export function isObjectLike(value: unknown): value is object {
  return value !== null && (typeof value === 'object' || typeof value === 'function');
}

/**
 * Plain object (not array, not built-in like Date/Map, has Object prototype or null).
 */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!isObjectLike(value) || Array.isArray(value) || isBuiltIn(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function isPromise(value: unknown): value is Promise<unknown> {
  return (
    isObject(value) &&
    'then' in value &&
    typeof (value as { then: unknown }).then === 'function'
  );
}

/**
 * Type guard to filter out undefined/null values and narrow to numbers.
 *
 * Useful for Chrome API calls that require numeric IDs (tabs, groups, windows).
 * Replaces inline `(id): id is number => typeof id === 'number'` patterns.
 *
 * Note: Returns true for NaN (typeof NaN === 'number'). Callers should validate
 * further if NaN is problematic for their use case.
 *
 * @example
 * const tabIds = tabs.map(t => t.id).filter(isDefinedNumber);
 * await chrome.tabs.remove(tabIds);
 * // Type: number[] (not (number | undefined)[])
 *
 * @example
 * const groupIds = groups.map(g => g.id).filter(isDefinedNumber);
 * await Promise.all(groupIds.map(id => TabGroup.get(id)));
 */
export function isDefinedNumber(value: unknown): value is number {
  return typeof value === 'number';
}
