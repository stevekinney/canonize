import * as z from 'zod';

import { ZodType } from '../constants.js';

/**
 * Get the Zod type name from a schema (Zod v4 uses _def.type)
 */
export function getZodTypeName(schema: z.ZodTypeAny): string {
  const candidates = [
    (schema._def as any).type,
    (schema._def as any).typeName,
    (schema as any).type,
  ];
  const rawType = candidates.find((candidate) => typeof candidate === 'string') ?? '';

  const withoutPrefix = rawType.replace(/^Zod/i, '');
  const lower = withoutPrefix.toLowerCase();
  const mapped: Record<string, string> = {
    nativeenum: ZodType.NATIVE_ENUM,
    discriminatedunion: ZodType.DISCRIMINATED_UNION,
  };

  return mapped[lower] ?? lower;
}

/**
 * Check if a schema is a specific Zod type
 */
export function isZodType(schema: z.ZodTypeAny, typeName: string): boolean {
  return getZodTypeName(schema) === typeName;
}

/**
 * Unwrap a schema from optional/nullable/default/catch wrappers
 */
export function unwrapSchema(schema: z.ZodTypeAny): z.ZodTypeAny {
  const typeName = getZodTypeName(schema);

  if (typeName === ZodType.OPTIONAL || typeName === ZodType.NULLABLE) {
    return unwrapSchema((schema._def as any).innerType);
  }

  if (typeName === ZodType.DEFAULT) {
    return unwrapSchema((schema._def as any).innerType);
  }

  if (typeName === ZodType.CATCH) {
    return unwrapSchema((schema._def as any).innerType);
  }

  if (typeName === ZodType.READONLY) {
    return unwrapSchema((schema._def as any).innerType);
  }

  return schema;
}

/**
 * Check if value is a plain object (not Date, Array, Map, Set, etc.)
 */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  if (Array.isArray(value)) return false;
  if (value instanceof Date) return false;
  if (value instanceof Map) return false;
  if (value instanceof Set) return false;
  if (value instanceof RegExp) return false;
  if (value instanceof Error) return false;
  if (ArrayBuffer.isView(value)) return false; // TypedArrays

  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Check if value is an array-like object
 */
export function isArrayLike(value: unknown): boolean {
  if (!isPlainObject(value)) return false;
  const obj = value;
  return typeof obj['length'] === 'number' && obj['length'] >= 0;
}

/**
 * Check if value is iterable
 */
export function isIterable(value: unknown): value is Iterable<unknown> {
  if (value == null) return false;
  return typeof (value as any)[Symbol.iterator] === 'function';
}
