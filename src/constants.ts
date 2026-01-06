// Boolean string values for stringbool logic
export const TRUTHY_STRINGS = ['true', 'yes', 'on', 'y', 't', 'enabled', '1'];

export const FALSY_STRINGS = ['false', 'no', 'off', 'n', 'f', 'disabled', '0'];

// Zod type names for schema detection (Zod v4 uses lowercase types)
export const ZodType = {
  STRING: 'string',
  NUMBER: 'number',
  BOOLEAN: 'boolean',
  DATE: 'date',
  BIGINT: 'bigint',
  NULL: 'null',
  UNDEFINED: 'undefined',
  NAN: 'nan',
  ARRAY: 'array',
  OBJECT: 'object',
  TUPLE: 'tuple',
  RECORD: 'record',
  ENUM: 'enum',
  NATIVE_ENUM: 'nativeEnum',
  LITERAL: 'literal',
  UNION: 'union',
  DISCRIMINATED_UNION: 'discriminatedUnion',
  INTERSECTION: 'intersection',
  MAP: 'map',
  SET: 'set',
  OPTIONAL: 'optional',
  NULLABLE: 'nullable',
  DEFAULT: 'default',
  CATCH: 'catch',
  LAZY: 'lazy',
  READONLY: 'readonly',
  BRANDED: 'branded',
  ANY: 'any',
  UNKNOWN: 'unknown',
  NEVER: 'never',
  CUSTOM: 'custom',
} as const;
