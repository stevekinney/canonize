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

export type CanonizePath = Array<string | number>;

export type CanonizeWarningCode = 'coerced' | 'defaulted' | 'parsed';

export type CanonizeWarning = {
  path: CanonizePath;
  code: CanonizeWarningCode;
  from: unknown;
  to: unknown;
  via: string;
};

export type CanonizeReport = {
  warnings: CanonizeWarning[];
  cost: number;
};

export type CanonizeSafeParseResult<T> =
  | { success: true; data: T; report: CanonizeReport }
  | { success: false; error: z.ZodError; report: CanonizeReport };

export type CanonizeRepairHint = {
  path: string;
  message: string;
  suggestion: string;
};

function getKind(value: unknown): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (Array.isArray(value)) return 'array';
  if (value instanceof Map) return 'map';
  if (value instanceof Set) return 'set';
  if (value instanceof Date) return 'date';
  return typeof value;
}

function recordChange(
  report: CanonizeReport | undefined,
  path: CanonizePath,
  from: unknown,
  to: unknown,
  via: string,
  code: CanonizeWarningCode = 'coerced',
) {
  if (!report) return;
  if (Object.is(from, to)) return;
  report.warnings.push({ path: [...path], code, from, to, via });
}

function recordContainerChange(
  report: CanonizeReport | undefined,
  path: CanonizePath,
  from: unknown,
  to: unknown,
) {
  if (!report) return;
  const fromKind = getKind(from);
  const toKind = getKind(to);
  if (fromKind === toKind) return;
  const code: CanonizeWarningCode =
    fromKind === 'string' && ['array', 'object', 'map', 'set'].includes(toKind)
      ? 'parsed'
      : 'coerced';
  report.warnings.push({
    path: [...path],
    code,
    from,
    to,
    via: `${fromKind}->${toKind}`,
  });
}

/**
 * Main coercion dispatcher
 */
function coerceValue(
  schema: z.ZodTypeAny,
  value: unknown,
  tracker = new CircularTracker(),
  report?: CanonizeReport,
  path: CanonizePath = [],
): unknown {
  const typeName = getZodTypeName(schema);

  if (typeName === 'pipe') {
    const outSchema = (schema._def as any)?.out ?? (schema._def as any)?.schema;
    if (outSchema) {
      return coerceValue(outSchema, value, tracker, report, path);
    }
  }

  // Handle wrappers first
  if (typeName === ZodType.OPTIONAL) {
    if (value === undefined) return undefined;
    return coerceValue((schema._def as any).innerType, value, tracker, report, path);
  }

  if (typeName === ZodType.NULLABLE) {
    if (value === null) return null;
    // Aggressive coercion: coerce empty string to null (prevents '' → {} for objects)
    if (value === '') {
      const coerced = null;
      recordChange(report, path, value, coerced, 'empty-string->null');
      return coerced;
    }
    return coerceValue((schema._def as any).innerType, value, tracker, report, path);
  }

  if (typeName === ZodType.DEFAULT) {
    if (value === undefined) {
      const defaultValue = (schema._def as any).defaultValue();
      recordChange(report, path, value, defaultValue, 'default', 'defaulted');
      return defaultValue;
    }
    return coerceValue((schema._def as any).innerType, value, tracker, report, path);
  }

  if (typeName === ZodType.CATCH) {
    // Just coerce the inner type and let Zod's native .catch() handle validation errors
    return coerceValue((schema._def as any).innerType, value, tracker, report, path);
  }

  if (typeName === ZodType.READONLY) {
    const result = coerceValue(
      (schema._def as any).innerType,
      value,
      tracker,
      report,
      path,
    );
    // Freeze the result
    if (typeof result === 'object' && result !== null) {
      return Object.freeze(result);
    }
    return result;
  }

  if (typeName === ZodType.LAZY) {
    const lazySchema = (schema._def as any).getter();
    return coerceValue(lazySchema, value, tracker, report, path);
  }

  // Primitive types
  if (typeName === ZodType.STRING) {
    const coerced = coerceToString(value, tracker);
    recordChange(report, path, value, coerced, `${getKind(value)}->string`);
    return coerced;
  }

  if (typeName === ZodType.NUMBER) {
    const num = coerceToNumber(value);
    let result = num;

    // Check for Zod v4 number format
    const defData = schema._def as any;
    if (defData.check === 'number_format' && defData.format === 'safeint') {
      // z.int() - safe integer
      result = coerceToInteger(num);
      recordChange(report, path, value, result, `${getKind(value)}->number`);
      return result;
    }
    if (defData.check === 'number_format' && defData.format === 'int32') {
      // z.int32() - 32-bit integer
      result = coerceToInt32(num);
      recordChange(report, path, value, result, `${getKind(value)}->number`);
      return result;
    }

    recordChange(report, path, value, result, `${getKind(value)}->number`);
    return result;
  }

  if (typeName === ZodType.BOOLEAN) {
    const coerced = coerceToBoolean(value);
    recordChange(report, path, value, coerced, `${getKind(value)}->boolean`);
    return coerced;
  }

  if (typeName === ZodType.DATE) {
    const coerced = coerceToDate(value);
    recordChange(report, path, value, coerced, `${getKind(value)}->date`);
    return coerced;
  }

  if (typeName === ZodType.BIGINT) {
    const coerced = coerceToBigInt(value);
    recordChange(report, path, value, coerced, `${getKind(value)}->bigint`);
    return coerced;
  }

  if (typeName === ZodType.NULL) {
    const coerced = coerceToNull(value);
    recordChange(report, path, value, coerced, `${getKind(value)}->null`);
    return coerced;
  }

  if (typeName === ZodType.NAN) {
    const coerced = coerceToNaN(value);
    recordChange(report, path, value, coerced, `${getKind(value)}->nan`);
    return coerced;
  }

  if (typeName === ZodType.ANY || typeName === ZodType.UNKNOWN) {
    // Pass through as-is
    return value;
  }

  if (typeName === ZodType.CUSTOM) {
    return coerceCustomSchema(schema, value, tracker, report, path);
  }

  if (typeName === ZodType.NEVER) {
    throw new Error('Cannot coerce to never type');
  }

  // Array
  if (typeName === ZodType.ARRAY) {
    const elementSchema = (schema._def as any).element;
    const coerced = coerceToArray(
      value,
      elementSchema,
      (index, v, t) => coerceValue(elementSchema, v, t, report, [...path, index]),
      tracker,
    );
    recordContainerChange(report, path, value, coerced);
    return coerced;
  }

  // Object
  if (typeName === ZodType.OBJECT) {
    const shape = (schema._def as any).shape;
    const coerced = coerceToObject(
      value,
      shape,
      (key, v, t) => {
        if (key in shape) {
          return coerceValue(shape[key], v, t, report, [...path, key]);
        }
        return v;
      },
      tracker,
    );
    recordContainerChange(report, path, value, coerced);
    return coerced;
  }

  // Tuple
  if (typeName === ZodType.TUPLE) {
    const items = (schema._def as any).items;
    const coerced = coerceToTuple(
      value,
      items,
      (index, v, t) => coerceValue(items[index], v, t, report, [...path, index]),
      tracker,
    );
    recordContainerChange(report, path, value, coerced);
    return coerced;
  }

  // Record
  if (typeName === ZodType.RECORD) {
    const valueType = (schema._def as any).valueType;
    const coerced = coerceToRecord(
      value,
      valueType,
      (key, v, t) => coerceValue(valueType, v, t, report, [...path, key]),
      tracker,
    );
    recordContainerChange(report, path, value, coerced);
    return coerced;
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

    const coerced = coerceToEnum(value, validValues, entries);
    recordChange(report, path, value, coerced, `${getKind(value)}->enum`);
    return coerced;
  }

  // Literal
  if (typeName === ZodType.LITERAL) {
    const defData = schema._def as any;
    const literalValue = defData.values[0];
    const coerced = coerceToLiteral(value, literalValue);
    recordChange(report, path, value, coerced, `${getKind(value)}->literal`);
    return coerced;
  }

  // Discriminated Union (check before regular union, as discriminated unions have type === "union" in Zod v4)
  if (typeName === ZodType.UNION && (schema._def as any).discriminator) {
    const discriminator = (schema._def as any).discriminator;
    const options = (schema._def as any).options;
    return coerceToDiscriminatedUnion(
      value,
      discriminator,
      options,
      (index, v, t) => coerceValue(options[index], v, t, report, path),
      tracker,
    );
  }

  // Union
  if (typeName === ZodType.UNION) {
    const options = (schema._def as any).options;
    return coerceToUnion(
      value,
      options,
      (index, v, t) => coerceValue(options[index], v, t, report, path),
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
      (v, t) => coerceValue(left, v, t, report, path),
      (v, t) => coerceValue(right, v, t, report, path),
      tracker,
    );
  }

  // Map
  if (typeName === ZodType.MAP) {
    const keyType = (schema._def as any).keyType;
    const valueType = (schema._def as any).valueType;
    const coerced = coerceToMap(
      value,
      keyType,
      valueType,
      (v, t) => coerceValue(keyType, v, t),
      (v, t) => coerceValue(valueType, v, t),
      tracker,
    );
    recordContainerChange(report, path, value, coerced);
    return coerced;
  }

  // Set
  if (typeName === ZodType.SET) {
    const coerced = coerceSetSchema(value, schema, tracker, report, path);
    recordContainerChange(report, path, value, coerced);
    return coerced;
  }

  // Fallback: return as-is
  return value;
}

function coerceSetSchema(
  value: unknown,
  schema: z.ZodTypeAny,
  tracker: CircularTracker,
  report?: CanonizeReport,
  path: CanonizePath = [],
) {
  const valueType = (schema._def as any).valueType;
  return coerceToSet(
    value,
    valueType,
    (v, t) => coerceValue(valueType, v, t, report, path),
    tracker,
  );
}

function coerceCustomSchema(
  schema: z.ZodTypeAny,
  value: unknown,
  tracker: CircularTracker,
  report?: CanonizeReport,
  path: CanonizePath = [],
) {
  const defData = schema._def as any;
  const predicate = typeof defData?.fn === 'function' ? defData.fn : null;

  if (!predicate) {
    return value;
  }

  const attempts: Array<{ via: string; attempt: () => unknown }> = [
    { via: 'custom', attempt: () => value },
    { via: 'date', attempt: () => coerceToDate(value) },
    { via: 'number', attempt: () => coerceToNumber(value) },
    { via: 'bigint', attempt: () => coerceToBigInt(value) },
    { via: 'boolean', attempt: () => coerceToBoolean(value) },
    { via: 'string', attempt: () => coerceToString(value, tracker) },
  ];

  for (const { attempt, via } of attempts) {
    let coerced: unknown;

    try {
      coerced = attempt();
    } catch {
      continue;
    }

    try {
      if (predicate(coerced)) {
        recordChange(report, path, value, coerced, `custom:${via}`);
        return coerced;
      }
    } catch {
      continue;
    }
  }

  return value;
}

export type CanonizeSchema<T extends z.ZodTypeAny> = T & {};

function isZodSchema(value: unknown): value is z.ZodTypeAny {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as any).safeParse === 'function'
  );
}

type CanonizeNormalizedSchema<T extends z.ZodTypeAny | z.ZodRawShape> =
  T extends z.ZodTypeAny ? T : T extends z.ZodRawShape ? z.ZodObject<T> : z.ZodTypeAny;

function normalizeSchema<T extends z.ZodTypeAny | z.ZodRawShape>(
  schema: T,
): CanonizeNormalizedSchema<T> {
  return (isZodSchema(schema) ? schema : z.object(schema)) as CanonizeNormalizedSchema<T>;
}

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
// Raw shape
export function canonize<T extends z.ZodRawShape>(schema: T): z.ZodObject<T>;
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
export function canonize<T extends z.ZodTypeAny | z.ZodRawShape>(schema: T): any {
  const normalizedSchema = normalizeSchema(schema);

  // Use preprocess to coerce BEFORE validation
  const preprocessed = z.preprocess((value) => {
    try {
      return coerceValue(normalizedSchema, value);
    } catch (error) {
      // Re-throw circular reference errors
      if (error instanceof Error && error.message.includes('Circular reference')) {
        throw error;
      }
      // For other coercion failures, return the original value
      // and let Zod validation handle it
      return value;
    }
  }, normalizedSchema);

  return preprocessed as any;
}

export function coerceWithReport<T extends z.ZodTypeAny | z.ZodRawShape>(
  schema: T,
  value: unknown,
): { value: unknown; report: CanonizeReport } {
  const normalizedSchema = normalizeSchema(schema);
  const report: CanonizeReport = { warnings: [], cost: 0 };
  let coerced: unknown;

  try {
    coerced = coerceValue(normalizedSchema, value, new CircularTracker(), report);
  } catch (error) {
    if (error instanceof Error && error.message.includes('Circular reference')) {
      throw error;
    }
    coerced = value;
  }

  report.cost = report.warnings.length;
  return { value: coerced, report };
}

export function safeParseWithReport<T extends z.ZodTypeAny | z.ZodRawShape>(
  schema: T,
  value: unknown,
): CanonizeSafeParseResult<z.infer<CanonizeNormalizedSchema<T>>> {
  const normalizedSchema = normalizeSchema(schema);
  const { value: coerced, report } = coerceWithReport(normalizedSchema, value);
  const parsed = (normalizedSchema as z.ZodTypeAny).safeParse(coerced);

  if (parsed.success) {
    return {
      success: true,
      data: parsed.data as z.infer<CanonizeNormalizedSchema<T>>,
      report,
    };
  }
  return { success: false, error: parsed.error, report };
}

export function createRepairHints(
  error: z.ZodError,
  options: { rootLabel?: string } = {},
): CanonizeRepairHint[] {
  const rootLabel = options.rootLabel ?? 'input';
  return error.issues.map((issue) => {
    const safePath = issue.path.filter(
      (segment): segment is string | number =>
        typeof segment === 'string' || typeof segment === 'number',
    );
    const path = formatPath(safePath, rootLabel);
    return {
      path,
      message: issue.message,
      suggestion: buildSuggestion(issue, path),
    };
  });
}

function formatPath(path: CanonizePath, rootLabel: string): string {
  if (!path.length) return rootLabel;
  let result = '';
  for (const segment of path) {
    if (typeof segment === 'number') {
      result += `[${segment}]`;
      continue;
    }
    result = result ? `${result}.${segment}` : segment;
  }
  return result;
}

function buildSuggestion(issue: z.ZodIssue, pathLabel: string): string {
  const issueData = issue as any;
  const expected = issueData?.expected;

  if (issue.code === 'invalid_type') {
    if (/received undefined/i.test(issue.message)) {
      return `Add required field ${pathLabel}.`;
    }
    if (expected) {
      return `Provide a ${expected} for ${pathLabel}.`;
    }
    return `Provide a valid value for ${pathLabel}.`;
  }

  if (issue.code === 'invalid_value' && Array.isArray(issueData?.values)) {
    return `Use one of ${issueData.values.join(', ')} for ${pathLabel}.`;
  }

  if (issue.code === 'too_small') {
    const minimum = issueData?.minimum;
    if (issueData?.origin === 'string') {
      return `Provide a longer string for ${pathLabel} (min ${minimum}).`;
    }
    if (issueData?.origin === 'array') {
      return `Provide at least ${minimum} item(s) for ${pathLabel}.`;
    }
    if (issueData?.origin === 'number') {
      return `Provide a number >= ${minimum} for ${pathLabel}.`;
    }
  }

  if (issue.code === 'too_big') {
    const maximum = issueData?.maximum;
    if (issueData?.origin === 'string') {
      return `Provide a shorter string for ${pathLabel} (max ${maximum}).`;
    }
    if (issueData?.origin === 'array') {
      return `Provide no more than ${maximum} item(s) for ${pathLabel}.`;
    }
    if (issueData?.origin === 'number') {
      return `Provide a number <= ${maximum} for ${pathLabel}.`;
    }
  }

  if (issue.code === 'invalid_union') {
    return `Provide a value that matches one of the supported shapes for ${pathLabel}.`;
  }

  return issue.message;
}
