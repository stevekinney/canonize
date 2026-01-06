import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

const NumberArraySchema = z.array(z.number());
const StringArraySchema = z.array(z.string());

// From arrays - pass through with element coercion
it('correctly parses a valid array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse([1, 2, 3])).toEqual([1, 2, 3]);
});

it('correctly coerces array elements to correct type', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse(['1', '2', '3'])).toEqual([1, 2, 3]);
});

it('correctly coerces mixed array elements', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse(['1', 2, '3'])).toEqual([1, 2, 3]);
});

it('correctly handles empty array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse([])).toEqual([]);
});

// Single element arrays
it('correctly handles array with single element', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse([42])).toEqual([42]);
});

it('correctly coerces single element', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse(['42'])).toEqual([42]);
});

// Nested arrays
it('correctly handles nested arrays', () => {
  const NestedArraySchema = z.array(z.array(z.number()));
  const schema = canonize(NestedArraySchema);
  expect(
    schema.parse([
      [1, 2],
      [3, 4],
    ]),
  ).toEqual([
    [1, 2],
    [3, 4],
  ]);
});

it('correctly coerces elements in nested arrays', () => {
  const NestedArraySchema = z.array(z.array(z.number()));
  const schema = canonize(NestedArraySchema);
  expect(
    schema.parse([
      ['1', '2'],
      ['3', '4'],
    ]),
  ).toEqual([
    [1, 2],
    [3, 4],
  ]);
});

it('correctly handles deeply nested arrays', () => {
  const DeepArraySchema = z.array(z.array(z.array(z.number())));
  const schema = canonize(DeepArraySchema);
  expect(schema.parse([[[1, 2]], [[3, 4]]])).toEqual([[[1, 2]], [[3, 4]]]);
});

// Mixed types in array (before coercion)
it('correctly coerces booleans in number array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse([true, false, 1])).toEqual([1, 0, 1]);
});

it('correctly coerces null in number array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse([null, 1, null])).toEqual([0, 1, 0]);
});

it('correctly coerces mixed types in string array', () => {
  const schema = canonize(StringArraySchema);
  expect(schema.parse([1, true, null, 'hello'])).toEqual(['1', 'true', '', 'hello']);
});

// Sparse arrays
it('correctly handles sparse arrays', () => {
  // In Zod v4, z.number() rejects undefined, so we need to use a union type
  const schema = canonize(z.array(z.union([z.number(), z.undefined()])));
  const sparse = [1, , 3];
  expect(schema.parse(sparse)).toEqual([1, undefined, 3]);
});

it('correctly coerces undefined in sparse arrays', () => {
  // In Zod v4, z.number() rejects NaN, so we need to use a union type
  const schema = canonize(z.array(z.union([z.number(), z.nan()])));
  const result = schema.parse([1, undefined, 3]);
  expect(result.length).toBe(3);
  expect(result[0]).toBe(1);
  expect(Number.isNaN(result[1])).toBe(true); // undefined coerced to NaN
  expect(result[2]).toBe(3);
});

// From strings - JSON.parse
it('correctly parses valid JSON array string', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse('[1,2,3]')).toEqual([1, 2, 3]);
});

it('correctly parses and coerces from JSON string', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse('["1","2","3"]')).toEqual([1, 2, 3]);
});

it('correctly parses empty JSON array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse('[]')).toEqual([]);
});

it('throws on invalid JSON string', () => {
  const schema = canonize(NumberArraySchema);
  expect(() => schema.parse('not json')).toThrow();
});

// From strings - comma-separated values
it('correctly parses comma-separated numbers', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse('1,2,3')).toEqual([1, 2, 3]);
});

it('correctly parses comma-separated strings', () => {
  const schema = canonize(StringArraySchema);
  expect(schema.parse('a,b,c')).toEqual(['a', 'b', 'c']);
});

it('correctly handles comma-separated with spaces', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse('1, 2, 3')).toEqual([1, 2, 3]);
});

// From strings - single value
it('correctly wraps single numeric string in array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse('42')).toEqual([42]);
});

it('correctly wraps single string in array', () => {
  const schema = canonize(StringArraySchema);
  expect(schema.parse('hello')).toEqual(['hello']);
});

it('correctly handles empty string as empty array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse('')).toEqual([]);
});

// From null
it('correctly coerces null to empty array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse(null)).toEqual([]);
});

// From numbers
it('correctly wraps number in array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse(42)).toEqual([42]);
});

it('correctly wraps 0 in array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse(0)).toEqual([0]);
});

it('correctly wraps negative number in array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse(-42)).toEqual([-42]);
});

// From booleans
it('correctly wraps true in array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse(true)).toEqual([1]);
});

it('correctly wraps false in array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse(false)).toEqual([0]);
});

it('correctly wraps boolean in string array', () => {
  const schema = canonize(StringArraySchema);
  expect(schema.parse(true)).toEqual(['true']);
});

// From objects - Object.values()
it('correctly converts object to array via Object.values', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse({ a: 1, b: 2, c: 3 })).toEqual([1, 2, 3]);
});

it('correctly converts and coerces object values', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse({ a: '1', b: '2', c: '3' })).toEqual([1, 2, 3]);
});

it('correctly handles empty object as empty array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse({})).toEqual([]);
});

it('correctly converts object with mixed values', () => {
  const schema = canonize(StringArraySchema);
  expect(schema.parse({ a: 1, b: true, c: 'hello' })).toEqual(['1', 'true', 'hello']);
});

// Arrays of objects with recursive coercion
const PersonArraySchema = z.array(
  z.object({
    name: z.string(),
    age: z.number(),
  }),
);

it('correctly handles array of objects', () => {
  const schema = canonize(PersonArraySchema);
  expect(
    schema.parse([
      { name: 'Alice', age: 30 },
      { name: 'Bob', age: 25 },
    ]),
  ).toEqual([
    { name: 'Alice', age: 30 },
    { name: 'Bob', age: 25 },
  ]);
});

it('correctly coerces properties in array of objects', () => {
  const schema = canonize(PersonArraySchema);
  expect(
    schema.parse([
      { name: 123, age: '30' },
      { name: 'Bob', age: '25' },
    ]),
  ).toEqual([
    { name: '123', age: 30 },
    { name: 'Bob', age: 25 },
  ]);
});

it('correctly handles empty array of objects', () => {
  const schema = canonize(PersonArraySchema);
  expect(schema.parse([])).toEqual([]);
});

// Element schema coercion scenarios
it('correctly coerces string array from number array', () => {
  const schema = canonize(StringArraySchema);
  expect(schema.parse([1, 2, 3])).toEqual(['1', '2', '3']);
});

it('correctly coerces number array from string array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse(['1', '2', '3'])).toEqual([1, 2, 3]);
});

// Boolean array
const BooleanArraySchema = z.array(z.boolean());

it('correctly coerces to boolean array from numbers', () => {
  const schema = canonize(BooleanArraySchema);
  expect(schema.parse([0, 1, 2])).toEqual([false, true, true]);
});

it('correctly coerces to boolean array from strings', () => {
  const schema = canonize(BooleanArraySchema);
  expect(schema.parse(['true', 'false', 'yes', 'no'])).toEqual([true, false, true, false]);
});

// Arrays with Symbol.toPrimitive elements
it('correctly handles elements with Symbol.toPrimitive', () => {
  const schema = canonize(NumberArraySchema);
  const obj = {
    [Symbol.toPrimitive](hint: string) {
      return hint === 'number' ? 42 : 42;
    },
  };
  expect(schema.parse([obj, 1, 2])).toEqual([42, 1, 2]);
});

// Arrays with toString elements
it('correctly handles elements with custom toString', () => {
  const schema = canonize(StringArraySchema);
  const obj = {
    toString() {
      return 'custom';
    },
  };
  expect(schema.parse([obj, 'hello'])).toEqual(['custom', 'hello']);
});

// Large arrays
it('correctly handles large arrays', () => {
  const schema = canonize(NumberArraySchema);
  const large = Array.from({ length: 1000 }, (_, i) => i);
  expect(schema.parse(large)).toEqual(large);
});

it('correctly coerces large arrays', () => {
  const schema = canonize(NumberArraySchema);
  const large = Array.from({ length: 1000 }, (_, i) => String(i));
  const expected = Array.from({ length: 1000 }, (_, i) => i);
  expect(schema.parse(large)).toEqual(expected);
});

// Arrays with array methods preserved
it('maintains array prototype methods', () => {
  const schema = canonize(NumberArraySchema);
  const result = schema.parse([1, 2, 3]);
  expect(typeof result.map).toBe('function');
  expect(typeof result.filter).toBe('function');
  expect(result instanceof Array).toBe(true);
});

// Array-like objects
it('correctly coerces array-like object to array', () => {
  const schema = canonize(NumberArraySchema);
  const arrayLike = { 0: 1, 1: 2, 2: 3, length: 3 };
  expect(schema.parse(arrayLike)).toEqual([1, 2, 3]);
});

it('correctly coerces array-like with string indices', () => {
  const schema = canonize(StringArraySchema);
  const arrayLike = { 0: 'a', 1: 'b', 2: 'c', length: 3 };
  expect(schema.parse(arrayLike)).toEqual(['a', 'b', 'c']);
});

it('correctly handles array-like with gaps', () => {
  // In Zod v4, z.number() rejects undefined, so we need to use a union type
  const schema = canonize(z.array(z.union([z.number(), z.undefined()])));
  const arrayLike = { 0: 1, 2: 3, length: 3 };
  expect(schema.parse(arrayLike)).toEqual([1, undefined, 3]);
});

it('correctly coerces arguments object to array', () => {
  const schema = canonize(NumberArraySchema);
  (function () {
    expect(schema.parse(arguments)).toEqual([1, 2, 3]);
  })(1, 2, 3);
});

// TypedArrays
it('correctly coerces Uint8Array to array', () => {
  const schema = canonize(NumberArraySchema);
  const typed = new Uint8Array([1, 2, 3]);
  expect(schema.parse(typed)).toEqual([1, 2, 3]);
});

it('correctly coerces Int32Array to array', () => {
  const schema = canonize(NumberArraySchema);
  const typed = new Int32Array([42, -42, 0]);
  expect(schema.parse(typed)).toEqual([42, -42, 0]);
});

it('correctly coerces Float64Array to array', () => {
  const schema = canonize(NumberArraySchema);
  const typed = new Float64Array([1.5, 2.5, 3.5]);
  expect(schema.parse(typed)).toEqual([1.5, 2.5, 3.5]);
});

it('correctly coerces BigInt64Array to array', () => {
  const schema = canonize(NumberArraySchema);
  const typed = new BigInt64Array([1n, 2n, 3n]);
  expect(schema.parse(typed)).toEqual([1, 2, 3]);
});

// Set to array
it('correctly coerces Set to array', () => {
  const schema = canonize(NumberArraySchema);
  const set = new Set([1, 2, 3]);
  expect(schema.parse(set)).toEqual([1, 2, 3]);
});

it('correctly coerces and converts Set elements', () => {
  const schema = canonize(NumberArraySchema);
  const set = new Set(['1', '2', '3']);
  expect(schema.parse(set)).toEqual([1, 2, 3]);
});

it('correctly coerces empty Set to empty array', () => {
  const schema = canonize(NumberArraySchema);
  const set = new Set();
  expect(schema.parse(set)).toEqual([]);
});

// Map to array (values only)
it('correctly coerces Map values to array', () => {
  const schema = canonize(NumberArraySchema);
  const map = new Map([
    ['a', 1],
    ['b', 2],
    ['c', 3],
  ]);
  expect(schema.parse(map)).toEqual([1, 2, 3]);
});

it('correctly coerces empty Map to empty array', () => {
  const schema = canonize(NumberArraySchema);
  const map = new Map();
  expect(schema.parse(map)).toEqual([]);
});

// BigInt elements
it('correctly coerces array with BigInt elements to number array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse([1n, 2n, 3n])).toEqual([1, 2, 3]);
});

it('correctly coerces array with mixed BigInt and numbers', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse([1n, 2, 3n])).toEqual([1, 2, 3]);
});

it('correctly coerces large BigInt elements', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse([9007199254740992n])).toEqual([9007199254740992]);
});

// Frozen and sealed arrays
it('correctly handles frozen arrays', () => {
  const schema = canonize(NumberArraySchema);
  const frozen = Object.freeze([1, 2, 3]);
  expect(schema.parse(frozen)).toEqual([1, 2, 3]);
});

it('correctly handles sealed arrays', () => {
  const schema = canonize(NumberArraySchema);
  const sealed = Object.seal([1, 2, 3]);
  expect(schema.parse(sealed)).toEqual([1, 2, 3]);
});

// Circular references
it('handles circular references in arrays', () => {
  const schema = canonize(NumberArraySchema);
  const arr: any = [1, 2];
  arr.push(arr);
  expect(() => schema.parse(arr)).toThrow();
});

it('handles nested circular references', () => {
  const schema = canonize(z.array(z.array(z.number())));
  const inner: any = [1, 2];
  const outer: any = [inner];
  inner.push(outer);
  expect(() => schema.parse(outer)).toThrow();
});

// Array subclasses
it('correctly handles Array subclass instances', () => {
  const schema = canonize(NumberArraySchema);
  class CustomArray extends Array {}
  const custom = new CustomArray(1, 2, 3);
  expect(schema.parse(custom)).toEqual([1, 2, 3]);
});

// Strings with special delimiters
it('correctly parses semicolon-separated values', () => {
  const schema = canonize(StringArraySchema);
  expect(schema.parse('a;b;c')).toEqual(['a', 'b', 'c']);
});

it('correctly parses pipe-separated values', () => {
  const schema = canonize(StringArraySchema);
  expect(schema.parse('a|b|c')).toEqual(['a', 'b', 'c']);
});

// Objects with numeric keys only
it('correctly converts object with only numeric keys to array', () => {
  const schema = canonize(NumberArraySchema);
  expect(schema.parse({ 0: 10, 1: 20, 2: 30 })).toEqual([10, 20, 30]);
});

// Zod wrappers - .optional()
it('correctly handles optional array with value', () => {
  const schema = canonize(NumberArraySchema.optional());
  expect(schema.parse([1, 2, 3])).toEqual([1, 2, 3]);
});

it('correctly handles optional array with undefined', () => {
  const schema = canonize(NumberArraySchema.optional());
  expect(schema.parse(undefined)).toBe(undefined);
});

it('correctly coerces string to optional array', () => {
  const schema = canonize(NumberArraySchema.optional());
  expect(schema.parse('1,2,3')).toEqual([1, 2, 3]);
});

// Zod wrappers - .nullable()
it('correctly handles nullable array with value', () => {
  const schema = canonize(NumberArraySchema.nullable());
  expect(schema.parse([1, 2, 3])).toEqual([1, 2, 3]);
});

it('correctly handles nullable array with null', () => {
  const schema = canonize(NumberArraySchema.nullable());
  expect(schema.parse(null)).toBe(null);
});

it('correctly coerces object to nullable array', () => {
  const schema = canonize(NumberArraySchema.nullable());
  expect(schema.parse({ a: 1, b: 2 })).toEqual([1, 2]);
});

// Zod wrappers - .default()
it('correctly handles default array with value', () => {
  const schema = canonize(NumberArraySchema.default([0]));
  expect(schema.parse([1, 2, 3])).toEqual([1, 2, 3]);
});

it('correctly uses default when undefined', () => {
  const schema = canonize(NumberArraySchema.default([0]));
  expect(schema.parse(undefined)).toEqual([0]);
});

it('correctly coerces with default', () => {
  const schema = canonize(NumberArraySchema.default([0]));
  expect(schema.parse('1,2,3')).toEqual([1, 2, 3]);
});

// Zod wrappers - .catch()
it('correctly handles catch array with valid value', () => {
  const schema = canonize(NumberArraySchema.catch([]));
  expect(schema.parse([1, 2, 3])).toEqual([1, 2, 3]);
});

it('correctly coerces string with catch', () => {
  const schema = canonize(NumberArraySchema.catch([]));
  expect(schema.parse('1,2,3')).toEqual([1, 2, 3]);
});

// Edge cases for better coverage
it('handles CSV with empty values', () => {
  const schema = canonize(StringArraySchema);
  expect(schema.parse('a,,c')).toEqual(['a', '', 'c']);
});

it('handles CSV with whitespace-only values', () => {
  const schema = canonize(StringArraySchema);
  expect(schema.parse('a, ,c')).toEqual(['a', '', 'c']);
});
