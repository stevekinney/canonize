import * as z from 'zod';

import { CircularTracker } from '../utilities/circular.js';

/**
 * Coerce value to intersection (must satisfy both types)
 * Strategy: Try to coerce to a value that satisfies both schemas
 */
export function coerceToIntersection(
  value: unknown,
  left: z.ZodTypeAny,
  right: z.ZodTypeAny,
  coerceLeft: (v: unknown, tracker: CircularTracker) => unknown,
  coerceRight: (v: unknown, tracker: CircularTracker) => unknown,
  tracker = new CircularTracker(),
): unknown {
  // Check if both types are objects - if so, coerce as merged object
  const leftTypeName = (left._def as any).type || (left._def as any).typeName;
  const rightTypeName = (right._def as any).type || (right._def as any).typeName;

  // Handle nested intersections or objects
  const leftIsObjectLike = leftTypeName === 'object' || leftTypeName === 'intersection';
  const rightIsObjectLike =
    rightTypeName === 'object' || rightTypeName === 'intersection';

  if (leftIsObjectLike && rightIsObjectLike) {
    // Both are objects or intersections, coerce with left first, then right
    const leftResult = coerceLeft(value, tracker);
    return coerceRight(leftResult, tracker);
  }

  // For record & object intersections
  if (
    (leftTypeName === 'record' && rightTypeName === 'object') ||
    (leftTypeName === 'object' && rightTypeName === 'record')
  ) {
    // Coerce with both - record first for all props, then object for specific props
    const leftResult = coerceLeft(value, tracker);
    return coerceRight(leftResult, tracker);
  }

  // For union intersections (e.g., intersection of two unions), try to find common type
  // Example: intersection(union[string, number], union[number, boolean]) = number
  if (leftTypeName === 'union' && rightTypeName === 'union') {
    // Try coercing with left first, then validate with right
    const leftResult = coerceLeft(value, tracker);

    // Check if the coerced result would validate with right schema
    const rightValidation = right.safeParse(leftResult);
    if (rightValidation.success) {
      return leftResult;
    }

    // Try the other direction
    const rightResult = coerceRight(value, tracker);
    const leftValidation = left.safeParse(rightResult);
    if (leftValidation.success) {
      return rightResult;
    }

    // Neither worked, return the value and let Zod validation fail
    return value;
  }

  // For literal & string intersections - coerce to the literal value
  if (
    (leftTypeName === 'literal' && rightTypeName === 'string') ||
    (leftTypeName === 'string' && rightTypeName === 'literal')
  ) {
    // Get the literal value (Zod v4 uses _def.values array)
    const literalSchema = leftTypeName === 'literal' ? left : right;
    const literalValues = (literalSchema._def as any).values;
    const literalValue = Array.isArray(literalValues) ? literalValues[0] : literalValues;

    // If value is a string, try to coerce to the literal value
    if (typeof value === 'string' && typeof literalValue === 'string') {
      // Case-insensitive match
      if (value.toLowerCase() === literalValue.toLowerCase()) {
        return literalValue;
      }
    }

    return value;
  }

  // For string & object intersections (e.g., string with length property)
  // JavaScript strings already have a length property, so just return the value
  // But Zod v4 won't accept this, so we can't do much here
  if (
    (leftTypeName === 'string' && rightTypeName === 'object') ||
    (leftTypeName === 'object' && rightTypeName === 'string')
  ) {
    // Just return the value - Zod v4 will reject this anyway
    return value;
  }

  // For array & object intersections
  if (
    (leftTypeName === 'array' && rightTypeName === 'object') ||
    (leftTypeName === 'object' && rightTypeName === 'array')
  ) {
    // Just return the value
    return value;
  }

  // For other cases, just return the value unchanged
  return value;
}
