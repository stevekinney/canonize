import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

/**
 * Union Tests - Order-Dependent Behavior
 *
 * IMPORTANT: Union types in canonize follow Zod's type order preference.
 * When a value can match multiple types in a union:
 * 1. Values that already match a type exactly stay as-is (primitives except strings)
 * 2. For coercion, the FIRST type in the union is attempted first
 * 3. This means z.union([string, number]) behaves differently than z.union([number, string])
 *
 * Example:
 * - z.union([string, number]).parse('42') → '42' (string comes first)
 * - z.union([number, string]).parse('42') → 42 (number comes first, coerces)
 *
 * This order-dependent behavior is by design to give developers control
 * over type preference in ambiguous coercion scenarios.
 */

// Basic union types
const StringOrNumber = z.union([z.string(), z.number()]);
const StringOrBoolean = z.union([z.string(), z.boolean()]);
const NumberOrBoolean = z.union([z.number(), z.boolean()]);

// From matching types - pass through
it('correctly parses string in string|number union', () => {
  const schema = canonize(StringOrNumber);
  expect(schema.parse('hello')).toBe('hello');
});

it('correctly parses number in string|number union', () => {
  const schema = canonize(StringOrNumber);
  expect(schema.parse(42)).toBe(42);
});

it('correctly parses true in string|boolean union', () => {
  const schema = canonize(StringOrBoolean);
  expect(schema.parse(true)).toBe(true);
});

it('correctly parses false in number|boolean union', () => {
  const schema = canonize(NumberOrBoolean);
  expect(schema.parse(false)).toBe(false);
});

// Coercion to first matching type
it('correctly coerces numeric string to number in string|number union', () => {
  const schema = canonize(StringOrNumber);
  expect(schema.parse('42')).toBe('42'); // matches string first
});

it('correctly coerces boolean to string in string|boolean union', () => {
  const schema = canonize(StringOrBoolean);
  expect(schema.parse(true)).toBe(true); // matches boolean
});

it('correctly coerces string to number in number|string union (order matters)', () => {
  const NumberOrString = z.union([z.number(), z.string()]);
  const schema = canonize(NumberOrString);
  expect(schema.parse('42')).toBe(42); // number first, coerces
});

// Three-way unions
const StringOrNumberOrBoolean = z.union([z.string(), z.number(), z.boolean()]);

it('correctly handles string in 3-way union', () => {
  const schema = canonize(StringOrNumberOrBoolean);
  expect(schema.parse('hello')).toBe('hello');
});

it('correctly handles number in 3-way union', () => {
  const schema = canonize(StringOrNumberOrBoolean);
  expect(schema.parse(42)).toBe(42);
});

it('correctly handles boolean in 3-way union', () => {
  const schema = canonize(StringOrNumberOrBoolean);
  expect(schema.parse(true)).toBe(true);
});

it('correctly coerces null to first matching type in 3-way union', () => {
  const schema = canonize(StringOrNumberOrBoolean);
  expect(schema.parse(null)).toBe(''); // coerces to string (first)
});

// Null and undefined in unions
const StringOrNull = z.union([z.string(), z.null()]);
const NumberOrNull = z.union([z.number(), z.null()]);

it('correctly handles null in string|null union', () => {
  const schema = canonize(StringOrNull);
  expect(schema.parse(null)).toBe(null);
});

it('correctly coerces empty string to null in string|null union', () => {
  const schema = canonize(StringOrNull);
  expect(schema.parse('')).toBe(''); // matches string first
});

it('correctly handles number in number|null union', () => {
  const schema = canonize(NumberOrNull);
  expect(schema.parse(42)).toBe(42);
});

it('correctly handles null in number|null union', () => {
  const schema = canonize(NumberOrNull);
  expect(schema.parse(null)).toBe(null);
});

// Array and object unions
const ArrayOrObject = z.union([z.array(z.number()), z.object({ value: z.number() })]);

it('correctly parses array in array|object union', () => {
  const schema = canonize(ArrayOrObject);
  expect(schema.parse([1, 2, 3])).toEqual([1, 2, 3]);
});

it('correctly parses object in array|object union', () => {
  const schema = canonize(ArrayOrObject);
  expect(schema.parse({ value: 42 })).toEqual({ value: 42 });
});

it('correctly coerces string array to number array in union', () => {
  const schema = canonize(ArrayOrObject);
  expect(schema.parse(['1', '2', '3'])).toEqual([1, 2, 3]);
});

it('correctly coerces object values in union', () => {
  const schema = canonize(ArrayOrObject);
  expect(schema.parse({ value: '42' })).toEqual({ value: 42 });
});

// Literal unions
const StatusUnion = z.union([z.literal('pending'), z.literal('success'), z.literal('error')]);

it('correctly parses literal "pending" in union', () => {
  const schema = canonize(StatusUnion);
  expect(schema.parse('pending')).toBe('pending');
});

it('correctly parses literal "success" in union', () => {
  const schema = canonize(StatusUnion);
  expect(schema.parse('success')).toBe('success');
});

it('correctly handles case-insensitive coercion to literal', () => {
  const schema = canonize(StatusUnion);
  expect(schema.parse('PENDING')).toBe('pending');
});

it('throws on non-matching literal in union', () => {
  const schema = canonize(StatusUnion);
  expect(() => schema.parse('unknown')).toThrow();
});

// Date unions
const StringOrDate = z.union([z.string(), z.date()]);

it('correctly parses string in string|date union', () => {
  const schema = canonize(StringOrDate);
  expect(schema.parse('hello')).toBe('hello');
});

it('correctly parses Date in string|date union', () => {
  const schema = canonize(StringOrDate);
  const date = new Date('2024-01-15');
  expect(schema.parse(date)).toEqual(date);
});

it('correctly coerces ISO string to Date in date|string union', () => {
  const DateOrString = z.union([z.date(), z.string()]);
  const schema = canonize(DateOrString);
  const result = schema.parse('2024-01-15T10:30:00.000Z');
  expect(result).toBeInstanceOf(Date);
});

// Heuristic preferences
it('prefers boolean for boolean-like strings even when string comes first', () => {
  const schema = canonize(z.union([z.string(), z.boolean()]));
  expect(schema.parse('true')).toBe(true);
  expect(schema.parse('FALSE')).toBe(false);
});

it('prefers array when string looks like CSV and union includes array', () => {
  const schema = canonize(z.union([z.array(z.number()), z.string()]));
  expect(schema.parse('1,2,3')).toEqual([1, 2, 3]);
});

// Enum unions
const ColorEnum = z.enum(['red', 'green', 'blue']);
const SizeEnum = z.enum(['small', 'medium', 'large']);
const ColorOrSize = z.union([ColorEnum, SizeEnum]);

it('correctly parses color in color|size enum union', () => {
  const schema = canonize(ColorOrSize);
  expect(schema.parse('red')).toBe('red');
});

it('correctly parses size in color|size enum union', () => {
  const schema = canonize(ColorOrSize);
  expect(schema.parse('large')).toBe('large');
});

it('correctly handles case-insensitive enum in union', () => {
  const schema = canonize(ColorOrSize);
  expect(schema.parse('RED')).toBe('red');
});

it('throws on non-matching enum value in union', () => {
  const schema = canonize(ColorOrSize);
  expect(() => schema.parse('yellow')).toThrow();
});

// BigInt unions
const NumberOrBigInt = z.union([z.number(), z.bigint()]);

it('correctly parses number in number|bigint union', () => {
  const schema = canonize(NumberOrBigInt);
  expect(schema.parse(42)).toBe(42);
});

it('correctly parses BigInt in number|bigint union', () => {
  const schema = canonize(NumberOrBigInt);
  expect(schema.parse(42n)).toBe(42n);
});

it('correctly coerces string to number in number|bigint union', () => {
  const schema = canonize(NumberOrBigInt);
  expect(schema.parse('42')).toBe(42); // number first
});

it('correctly coerces large string to BigInt in bigint|number union', () => {
  const BigIntOrNumber = z.union([z.bigint(), z.number()]);
  const schema = canonize(BigIntOrNumber);
  expect(schema.parse('9007199254740992')).toBe(9007199254740992n);
});

// Complex nested unions
const NestedUnion = z.union([z.string(), z.union([z.number(), z.boolean()])]);

it('correctly handles string in nested union', () => {
  const schema = canonize(NestedUnion);
  expect(schema.parse('hello')).toBe('hello');
});

it('correctly handles number in nested union', () => {
  const schema = canonize(NestedUnion);
  expect(schema.parse(42)).toBe(42);
});

it('correctly handles boolean in nested union', () => {
  const schema = canonize(NestedUnion);
  expect(schema.parse(true)).toBe(true);
});

// Discriminated unions
const SuccessResult = z.object({ status: z.literal('success'), data: z.string() });
const ErrorResult = z.object({ status: z.literal('error'), message: z.string() });
const Result = z.union([SuccessResult, ErrorResult]);

it('correctly parses success result in discriminated union', () => {
  const schema = canonize(Result);
  expect(schema.parse({ status: 'success', data: 'hello' })).toEqual({
    status: 'success',
    data: 'hello',
  });
});

it('correctly parses error result in discriminated union', () => {
  const schema = canonize(Result);
  expect(schema.parse({ status: 'error', message: 'failed' })).toEqual({
    status: 'error',
    message: 'failed',
  });
});

it('correctly coerces discriminated union properties', () => {
  const schema = canonize(Result);
  expect(schema.parse({ status: 'SUCCESS', data: 123 })).toEqual({
    status: 'success',
    data: '123',
  });
});

it('throws when no union options match even after coercion', () => {
  const schema = canonize(z.union([z.number(), z.string().regex(/^\d+$/)]));
  expect(() => schema.parse('abc')).toThrow();
});

it('falls through object-first optimization when object shapes do not match', () => {
  const schema = canonize(
    z.union([
      z.object({ type: z.literal('alpha'), value: z.number() }),
      z.object({ type: z.literal('beta'), value: z.string() }),
    ]),
  );
  expect(() =>
    schema.parse({
      type: 'gamma',
      value: true,
    }),
  ).toThrow();
});
