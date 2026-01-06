import * as z from 'zod';

// Collection coercers
import { coerceToArray } from './coercers/array.js';
import { coerceToBigInt } from './coercers/bigint.js';
import { coerceToBoolean } from './coercers/boolean.js';
import { coerceToDate } from './coercers/date.js';
import { coerceToDiscriminatedUnion } from './coercers/discriminated-union.js';
// Special type coercers
import { coerceToEnum } from './coercers/enum.js';
import { coerceToIntersection } from './coercers/intersection.js';
import { coerceToLiteral } from './coercers/literal.js';
// Map & Set coercers
import { coerceToMap, coerceToSet } from './coercers/map-set.js';
import { coerceToNaN } from './coercers/nan.js';
import { coerceToNull } from './coercers/null.js';
import { coerceToInt32, coerceToInteger, coerceToNumber } from './coercers/number.js';
import { coerceToObject } from './coercers/object.js';
import { coerceToRecord } from './coercers/record.js';
// Primitive coercers
import { coerceToString } from './coercers/string.js';
import { coerceToTuple } from './coercers/tuple.js';
import { coerceToUnion } from './coercers/union.js';
import { ZodType } from './constants.js';
import { CircularTracker } from './utilities/circular.js';
import { getZodTypeName } from './utilities/type-detection.js';

// Re-export utilities for advanced use cases
export { ZodType } from './constants.js';
export {
  type CanonizePrimitive,
  createCanonizePrimitive,
  createCanonizeSchema,
} from './create-schema.js';
export { CircularTracker } from './utilities/circular.js';
export { getZodTypeName, unwrapSchema } from './utilities/type-detection.js';

/**
 * Main coercion dispatcher
 */
function coerceValue(
  schema: z.ZodTypeAny,
  value: unknown,
  tracker = new CircularTracker(),
): unknown {
  const typeName = getZodTypeName(schema);

  // Handle wrappers first
  if (typeName === ZodType.OPTIONAL) {
    if (value === undefined) return undefined;
    return coerceValue((schema._def as any).innerType, value, tracker);
  }

  if (typeName === ZodType.NULLABLE) {
    if (value === null) return null;
    // Aggressive coercion: coerce empty string to null (prevents '' → {} for objects)
    if (value === '') {
      return null;
    }
    return coerceValue((schema._def as any).innerType, value, tracker);
  }

  if (typeName === ZodType.DEFAULT) {
    if (value === undefined) return (schema._def as any).defaultValue();
    return coerceValue((schema._def as any).innerType, value, tracker);
  }

  if (typeName === ZodType.CATCH) {
    // Just coerce the inner type and let Zod's native .catch() handle validation errors
    return coerceValue((schema._def as any).innerType, value, tracker);
  }

  if (typeName === ZodType.READONLY) {
    const result = coerceValue((schema._def as any).innerType, value, tracker);
    // Freeze the result
    if (typeof result === 'object' && result !== null) {
      return Object.freeze(result);
    }
    return result;
  }

  if (typeName === ZodType.LAZY) {
    const lazySchema = (schema._def as any).getter();
    return coerceValue(lazySchema, value, tracker);
  }

  // Primitive types
  if (typeName === ZodType.STRING) {
    return coerceToString(value, tracker);
  }

  if (typeName === ZodType.NUMBER) {
    const num = coerceToNumber(value);

    // Check for Zod v4 number format
    const defData = schema._def as any;
    if (defData.check === 'number_format' && defData.format === 'safeint') {
      // z.int() - safe integer
      return coerceToInteger(num);
    }
    if (defData.check === 'number_format' && defData.format === 'int32') {
      // z.int32() - 32-bit integer
      return coerceToInt32(num);
    }

    return num;
  }

  if (typeName === ZodType.BOOLEAN) {
    return coerceToBoolean(value);
  }

  if (typeName === ZodType.DATE) {
    return coerceToDate(value);
  }

  if (typeName === ZodType.BIGINT) {
    return coerceToBigInt(value);
  }

  if (typeName === ZodType.NULL) {
    return coerceToNull(value);
  }

  if (typeName === ZodType.NAN) {
    return coerceToNaN(value);
  }

  if (typeName === ZodType.ANY || typeName === ZodType.UNKNOWN) {
    // Pass through as-is
    return value;
  }

  if (typeName === ZodType.CUSTOM) {
    return coerceCustomSchema(schema, value, tracker);
  }

  if (typeName === ZodType.NEVER) {
    throw new Error('Cannot coerce to never type');
  }

  // Array
  if (typeName === ZodType.ARRAY) {
    const elementSchema = (schema._def as any).element;
    return coerceToArray(
      value,
      elementSchema,
      (v, t) => coerceValue(elementSchema, v, t),
      tracker,
    );
  }

  // Object
  if (typeName === ZodType.OBJECT) {
    const shape = (schema._def as any).shape;
    return coerceToObject(
      value,
      shape,
      (key, v, t) => {
        if (key in shape) {
          return coerceValue(shape[key], v, t);
        }
        return v;
      },
      tracker,
    );
  }

  // Tuple
  if (typeName === ZodType.TUPLE) {
    const items = (schema._def as any).items;
    return coerceToTuple(
      value,
      items,
      (index, v, t) => coerceValue(items[index], v, t),
      tracker,
    );
  }

  // Record
  if (typeName === ZodType.RECORD) {
    const valueType = (schema._def as any).valueType;
    return coerceToRecord(
      value,
      valueType,
      (v, t) => coerceValue(valueType, v, t),
      tracker,
    );
  }

  // Enum
  if (typeName === ZodType.ENUM) {
    const defData = schema._def as any;
    const entries = defData.entries;

    // Determine if this is a numeric enum by checking if any value is a number
    const allValues = Object.values(entries);
    const hasNumbers = allValues.some((v) => typeof v === 'number');

    // For numeric enums, Zod only validates against the numeric values
    // Filter to only numeric values if it's a numeric enum
    const validValues = hasNumbers
      ? allValues.filter((v) => typeof v === 'number')
      : Array.from(new Set(allValues));

    return coerceToEnum(value, validValues, entries);
  }

  // Literal
  if (typeName === ZodType.LITERAL) {
    const defData = schema._def as any;
    const literalValue = defData.values[0];
    return coerceToLiteral(value, literalValue);
  }

  // Discriminated Union (check before regular union, as discriminated unions have type === "union" in Zod v4)
  if (typeName === ZodType.UNION && (schema._def as any).discriminator) {
    const discriminator = (schema._def as any).discriminator;
    const options = (schema._def as any).options;
    return coerceToDiscriminatedUnion(
      value,
      discriminator,
      options,
      (index, v, t) => coerceValue(options[index], v, t),
      tracker,
    );
  }

  // Union
  if (typeName === ZodType.UNION) {
    const options = (schema._def as any).options;
    return coerceToUnion(
      value,
      options,
      (index, v, t) => coerceValue(options[index], v, t),
      tracker,
    );
  }

  // Intersection
  if (typeName === ZodType.INTERSECTION) {
    const left = (schema._def as any).left;
    const right = (schema._def as any).right;
    return coerceToIntersection(
      value,
      left,
      right,
      (v, t) => coerceValue(left, v, t),
      (v, t) => coerceValue(right, v, t),
      tracker,
    );
  }

  // Map
  if (typeName === ZodType.MAP) {
    const keyType = (schema._def as any).keyType;
    const valueType = (schema._def as any).valueType;
    return coerceToMap(
      value,
      keyType,
      valueType,
      (v, t) => coerceValue(keyType, v, t),
      (v, t) => coerceValue(valueType, v, t),
      tracker,
    );
  }

  // Set
  if (typeName === ZodType.SET) {
    return coerceSetSchema(value, schema, tracker);
  }

  // Fallback: return as-is
  return value;
}

function coerceSetSchema(value: unknown, schema: z.ZodTypeAny, tracker: CircularTracker) {
  const valueType = (schema._def as any).valueType;
  return coerceToSet(value, valueType, (v, t) => coerceValue(valueType, v, t), tracker);
}

function coerceCustomSchema(
  schema: z.ZodTypeAny,
  value: unknown,
  tracker: CircularTracker,
) {
  const defData = schema._def as any;
  const predicate = typeof defData?.fn === 'function' ? defData.fn : null;

  if (!predicate) {
    return value;
  }

  const attempts: Array<() => unknown> = [
    () => value,
    () => coerceToDate(value),
    () => coerceToNumber(value),
    () => coerceToBigInt(value),
    () => coerceToBoolean(value),
    () => coerceToString(value, tracker),
  ];

  for (const attempt of attempts) {
    let coerced: unknown;

    try {
      coerced = attempt();
    } catch {
      continue;
    }

    try {
      if (predicate(coerced)) {
        return coerced;
      }
    } catch {
      continue;
    }
  }

  return value;
}

export type CanonizeSchema<T extends z.ZodTypeAny> = T & {};

/**
 * Wrap a Zod schema with aggressive type coercion.
 *
 * This is the main export of the canonize library. It takes any Zod schema
 * and returns a new schema that will automatically coerce inputs to the
 * expected types before validation.
 *
 * @example
 * ```typescript
 * import { canonize } from 'canonize';
 * import { z } from 'zod';
 *
 * const schema = canonize(z.object({
 *   name: z.string(),
 *   age: z.number(),
 *   active: z.boolean()
 * }));
 *
 * // All of these will succeed:
 * schema.parse({ name: 'Alice', age: '30', active: 'yes' });
 * schema.parse({ name: 123, age: 30, active: 1 });
 * schema.parse({ name: ['Alice'], age: '30.5', active: 'true' });
 * ```
 *
 * Overloads preserve specific Zod types (e.g., ZodObject) so callers
 * retain exact schema types without needing casts.
 */
// Object
export function canonize<T extends z.ZodObject<any>>(schema: T): T;
// Array
export function canonize<T extends z.ZodArray<any>>(schema: T): T;
// Record
export function canonize<T extends z.ZodRecord<any, any>>(schema: T): T;
// Tuple
export function canonize<T extends z.ZodTuple<any, any>>(schema: T): T;
// Map
export function canonize<T extends z.ZodMap<any, any>>(schema: T): T;
// Set
export function canonize<T extends z.ZodSet<any>>(schema: T): T;
// Union
export function canonize<T extends z.ZodUnion<any>>(schema: T): T;
// Discriminated Union
export function canonize<T extends z.ZodDiscriminatedUnion<any, any>>(schema: T): T;
// Intersection
export function canonize<T extends z.ZodIntersection<any, any>>(schema: T): T;
// Primitives
export function canonize<T extends z.ZodString>(schema: T): T;
export function canonize<T extends z.ZodNumber>(schema: T): T;
export function canonize<T extends z.ZodBoolean>(schema: T): T;
export function canonize<T extends z.ZodBigInt>(schema: T): T;
export function canonize<T extends z.ZodDate>(schema: T): T;
export function canonize<T extends z.ZodNull>(schema: T): T;
export function canonize<T extends z.ZodNaN>(schema: T): T;
export function canonize<T extends z.ZodTypeAny>(schema: T): CanonizeSchema<T>;
export function canonize<T extends z.ZodTypeAny>(schema: T): CanonizeSchema<T> {
  // Use preprocess to coerce BEFORE validation
  const preprocessed = z.preprocess((value) => {
    try {
      return coerceValue(schema, value);
    } catch (error) {
      // Re-throw circular reference errors
      if (error instanceof Error && error.message.includes('Circular reference')) {
        throw error;
      }
      // For other coercion failures, return the original value
      // and let Zod validation handle it
      return value;
    }
  }, schema);

  return preprocessed as any as CanonizeSchema<T>;
}
