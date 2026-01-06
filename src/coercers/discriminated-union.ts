import * as z from 'zod';

import { CircularTracker } from '../utilities/circular.js';
import { normalizeString } from '../utilities/parsers.js';
import { isPlainObject } from '../utilities/type-detection.js';
import { coerceToNumber } from './number.js';

/**
 * Coerce value to discriminated union (intelligently matches based on discriminator)
 */
export function coerceToDiscriminatedUnion(
  value: unknown,
  discriminatorKey: string,
  options: z.ZodTypeAny[],
  coerceOption: (index: number, v: unknown, tracker: CircularTracker) => unknown,
  tracker = new CircularTracker(),
): unknown {
  // Must be an object to have a discriminator
  if (!isPlainObject(value)) {
    throw new Error('Discriminated union requires an object');
  }

  const obj = value;

  // Get discriminator value
  if (!(discriminatorKey in obj)) {
    throw new Error(`Missing discriminator key: ${discriminatorKey}`);
  }

  const discriminatorValue = obj[discriminatorKey];

  // Extract expected discriminator values from options
  const optionDiscriminators: any[] = [];
  for (const option of options) {
    // Each option should be an object schema with the discriminator as a literal
    // In Zod v4, use _def.type instead of _def.typeName
    const optionType = (option._def as any).type || (option._def as any).typeName;
    if (optionType === 'object') {
      // In Zod v4, shape is a getter function
      const shape =
        typeof (option._def as any).shape === 'function'
          ? (option._def as any).shape()
          : (option._def as any).shape;
      if (discriminatorKey in shape) {
        const discriminatorSchema = shape[discriminatorKey];
        const discriminatorType =
          discriminatorSchema._def.type || discriminatorSchema._def.typeName;
        if (discriminatorType === 'literal') {
          // In Zod v4, literal values are in _def.values array
          const value = discriminatorSchema._def.values
            ? discriminatorSchema._def.values[0]
            : discriminatorSchema._def.value;
          optionDiscriminators.push(value);
        }
      }
    }
  }

  // Try to match discriminator value (with coercion)
  for (let i = 0; i < optionDiscriminators.length; i++) {
    const expected = optionDiscriminators[i];

    // Exact match
    if (discriminatorValue === expected) {
      try {
        return coerceOption(i, value, tracker);
      } catch {
        // Continue to next option
      }
    }

    // String matching (case-insensitive)
    if (typeof expected === 'string' && typeof discriminatorValue === 'string') {
      if (normalizeString(expected) === normalizeString(discriminatorValue)) {
        try {
          // Update discriminator value to match expected case
          const updated = { ...obj, [discriminatorKey]: expected };
          return coerceOption(i, updated, tracker);
        } catch {
          // Continue to next option
        }
      }
    }

    // Number matching (with coercion)
    if (typeof expected === 'number') {
      const coerced = coerceToNumber(discriminatorValue);
      if (coerced === expected) {
        try {
          const updated = { ...obj, [discriminatorKey]: expected };
          return coerceOption(i, updated, tracker);
        } catch {
          // Continue to next option
        }
      }
    }
  }

  throw new Error(
    `No matching discriminated union option for discriminator: ${discriminatorValue}`,
  );
}
