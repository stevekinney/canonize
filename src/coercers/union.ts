import * as z from 'zod';

import { CircularTracker } from '../utilities/circular.js';

/**
 * Coerce value to union (tries coercion in order, with validation after each attempt)
 */
export function coerceToUnion(
  value: unknown,
  options: z.ZodTypeAny[],
  coerceOption: (index: number, v: unknown, tracker: CircularTracker) => unknown,
  tracker = new CircularTracker(),
): unknown {
  // Strategy: prefer exact matches for primitives, then structural matches, then coerce by order
  // This balances exact match preservation, structural matching, and type order preference
  // 1. Check if primitive value matches any type exactly (preserve existing primitives)
  // 2. Check if value structurally matches any type (e.g., object matches object schema better than array)
  // 3. Try coercing to first type - if successful, use it
  // 4. Try coercing to remaining types in order

  const errors: Error[] = [];

  // Step 0a: For primitive values (except strings) and Date objects, check if they match any type exactly first
  // This prevents over-coercion (e.g., number 42 in string|number union should stay as number,
  // Date object in string|date union should stay as Date)
  // Strings are excluded because they're highly coercible and union order should take precedence
  const isPrimitive = typeof value !== 'object' || value === null;
  const isString = typeof value === 'string';
  const isDate = value instanceof Date;
  if ((isPrimitive && !isString) || isDate) {
    for (let i = 0; i < options.length; i++) {
      const directResult = options[i]!.safeParse(value);
      if (directResult.success) {
        return value;
      }
    }
  }

  // Step 0b: If value is a plain object (not Date, not other special objects) and one of the options is an object/record schema,
  // try the object/record schema first (before trying string coercion which would convert object to string)
  const objectCandidate = tryObjectFirstCoercion(value, options, tracker, coerceOption);
  if (objectCandidate !== undefined) {
    return objectCandidate;
  }

  // Step 0c: If value is an array and union contains array, try array first
  // This prevents arrays from being converted to strings prematurely
  if (Array.isArray(value)) {
    for (let i = 0; i < options.length; i++) {
      const option = options[i]!;
      const type = (option._def as any)?.type || (option._def as any).typeName;
      if (type === 'array' || type === 'ZodArray') {
        try {
          const coerced = coerceOption(i, value, tracker);
          const coercedResult = options[i]!.safeParse(coerced);
          if (coercedResult.success) {
            return coerced;
          }
        } catch {
          // Continue to regular flow
        }
      }
    }
  }

  // Step 0d: If value is a string that looks like CSV/array and union contains array, try array first
  // This prevents '1,2,3' from being kept as string when it could be array
  if (typeof value === 'string' && value.trim() !== '') {
    const trimmed = value.trim();
    // Check if it looks like a CSV (has commas) or JSON array
    if (trimmed.includes(',') || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      for (let i = 0; i < options.length; i++) {
        const option = options[i]!;
        const type = (option._def as any)?.type || (option._def as any).typeName;
        if (type === 'array' || type === 'ZodArray') {
          try {
            const coerced = coerceOption(i, value, tracker);
            const coercedResult = options[i]!.safeParse(coerced);
            if (coercedResult.success) {
              return coerced;
            }
          } catch {
            // Continue to regular flow
          }
        }
      }
    }
  }

  // Step 0e: If value is a boolean-like string and union contains boolean, try boolean first
  // This prevents 'yes'/'true' from being kept as string when it could be boolean
  // But only for non-numeric boolean strings (avoid '1'/'0' which could be numbers or strings)
  if (typeof value === 'string' && value.trim() !== '') {
    const trimmed = value.trim().toLowerCase();
    // Non-numeric boolean strings only
    const nonNumericBooleanStrings = [
      'true',
      'false',
      'yes',
      'no',
      'on',
      'off',
      'y',
      'n',
      't',
      'f',
      'enabled',
      'disabled',
    ];
    if (nonNumericBooleanStrings.includes(trimmed)) {
      for (let i = 0; i < options.length; i++) {
        const option = options[i]!;
        const type = (option._def as any)?.type || (option._def as any).typeName;
        if (type === 'boolean') {
          try {
            const coerced = coerceOption(i, value, tracker);
            const coercedResult = options[i]!.safeParse(coerced);
            if (coercedResult.success) {
              return coerced;
            }
          } catch {
            // Continue to regular flow
          }
        }
      }
    }
  }

  // Step 1: Try coercing to first type (aggressive coercion to preferred type)
  if (options.length > 0) {
    const attempt = executeUnionAttempt(0, value, options, tracker, coerceOption);
    if (attempt.status === 'success') {
      return attempt.value;
    }
    if (attempt.status === 'validation') {
      errors.push(new Error(`Coercion to first type failed validation`));
    } else if (attempt.error) {
      errors.push(attempt.error);
    }
  }

  // Step 2: Try coercing to remaining types in order
  for (let i = 1; i < options.length; i++) {
    const attempt = executeUnionAttempt(i, value, options, tracker, coerceOption);
    if (attempt.status === 'success') {
      return attempt.value;
    }
    if (attempt.status === 'validation') {
      errors.push(new Error(`Coerced value does not match schema`));
    } else if (attempt.error) {
      errors.push(attempt.error);
    }
  }

  // All options failed
  throw new Error(
    `Cannot coerce value to any union type: ${errors.map((e) => e.message).join(', ')}`,
  );
}

function tryObjectFirstCoercion(
  value: unknown,
  options: z.ZodTypeAny[],
  _tracker: CircularTracker,
  coerceOption: (index: number, v: unknown, tracker: CircularTracker) => unknown,
): unknown | undefined {
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value) ||
    value instanceof Date
  ) {
    return undefined;
  }

  for (let i = 0; i < options.length; i++) {
    const option = options[i]!;
    const type = (option._def as any)?.type || (option._def as any).typeName;
    if (type === 'object' || type === 'ZodObject' || type === 'record') {
      try {
        const attemptTracker = new CircularTracker();
        const coerced = coerceOption(i, value, attemptTracker);
        const coercedResult = options[i]!.safeParse(coerced);
        if (coercedResult.success) {
          return coerced;
        }
      } catch {
        // Continue to regular flow
      }
    }
  }

  return undefined;
}

type UnionAttemptResult =
  | { status: 'success'; value: unknown }
  | { status: 'validation'; error?: undefined }
  | { status: 'error'; error: Error };

function executeUnionAttempt(
  index: number,
  value: unknown,
  options: z.ZodTypeAny[],
  tracker: CircularTracker,
  coerceOption: (idx: number, v: unknown, tracker: CircularTracker) => unknown,
): UnionAttemptResult {
  try {
    const coerced = coerceOption(index, value, tracker);
    const coercedResult = options[index]!.safeParse(coerced);
    if (coercedResult.success) {
      return { status: 'success', value: coerced };
    }
    return { status: 'validation' };
  } catch (error) {
    if (error instanceof Error && error.message.includes('Circular reference')) {
      throw error;
    }
    return { status: 'error', error: error as Error };
  }
}
