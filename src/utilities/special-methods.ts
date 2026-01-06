/**
 * Try to extract a primitive value from an object using special methods
 * Priority: Symbol.toPrimitive > toJSON > toString > valueOf
 */
export function extractPrimitiveValue(
  value: unknown,
  hint: 'string' | 'number' | 'default' = 'default',
): unknown {
  if (typeof value !== 'object' || value === null) {
    return value;
  }

  const obj = value as any;

  // Special case: Date objects should use toJSON (ISO string) for consistency
  if (value instanceof Date && typeof obj.toJSON === 'function') {
    try {
      return obj.toJSON();
    } catch {
      // Continue to next method
    }
  }

  // 1. Symbol.toPrimitive (highest priority for non-Date objects)
  if (Symbol.toPrimitive in obj) {
    try {
      return obj[Symbol.toPrimitive](hint);
    } catch {
      // Continue to next method
    }
  }

  // 2. toJSON
  if (typeof obj.toJSON === 'function') {
    try {
      return obj.toJSON();
    } catch {
      // Continue to next method
    }
  }

  // 3. toString (prefer for string hint)
  if (hint === 'string' && typeof obj.toString === 'function') {
    try {
      const result = obj.toString();
      if (result !== '[object Object]') {
        return result;
      }
    } catch {
      // Continue to next method
    }
  }

  // 4. valueOf
  if (typeof obj.valueOf === 'function') {
    try {
      const result = obj.valueOf();
      if (result !== obj) {
        // valueOf returned a primitive
        return result;
      }
    } catch {
      // Continue to next method
    }
  }

  // 5. toString as fallback
  if (hint !== 'string' && typeof obj.toString === 'function') {
    try {
      const result = obj.toString();
      if (result !== '[object Object]') {
        return result;
      }
    } catch {
      // Continue
    }
  }

  return value;
}

/**
 * Check if object has a specific special method
 */
export function hasSpecialMethod(value: unknown, method: string): boolean {
  if (typeof value !== 'object' || value === null) return false;
  return typeof (value as any)[method] === 'function';
}

/**
 * Try to get a Date value from an object using getTime() or toISOString()
 */
export function extractDateValue(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value !== 'object' || value === null) return null;

  const obj = value as any;

  // Try getTime() method
  if (typeof obj.getTime === 'function') {
    try {
      const time = obj.getTime();
      if (typeof time === 'number' && !isNaN(time)) {
        return new Date(time);
      }
    } catch {
      // Continue
    }
  }

  // Try toISOString() method
  if (typeof obj.toISOString === 'function') {
    try {
      const iso = obj.toISOString();
      const date = new Date(iso);
      if (!isNaN(date.getTime())) {
        return date;
      }
    } catch {
      // Continue
    }
  }

  return null;
}
