import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// From null - pass through
it('correctly parses null', () => {
  const schema = canonize(z.null());
  expect(schema.parse(null)).toBe(null);
});

// From empty string
it('correctly coerces empty string to null', () => {
  const schema = canonize(z.null());
  expect(schema.parse('')).toBe(null);
});

// From zero
it('correctly coerces 0 to null', () => {
  const schema = canonize(z.null());
  expect(schema.parse(0)).toBe(null);
});

it('correctly coerces -0 to null', () => {
  const schema = canonize(z.null());
  expect(schema.parse(-0)).toBe(null);
});

// From false
it('correctly coerces false to null', () => {
  const schema = canonize(z.null());
  expect(schema.parse(false)).toBe(null);
});

// From empty array
it('correctly coerces empty array to null', () => {
  const schema = canonize(z.null());
  expect(schema.parse([])).toBe(null);
});

// From empty object
it('correctly coerces empty object to null', () => {
  const schema = canonize(z.null());
  expect(schema.parse({})).toBe(null);
});

// Truthy values should throw
it('throws on non-empty string', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse('hello')).toThrow();
});

it('throws on positive number', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse(1)).toThrow();
});

it('throws on negative number', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse(-1)).toThrow();
});

it('throws on true', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse(true)).toThrow();
});

it('throws on non-empty array', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse([1])).toThrow();
});

it('throws on array with multiple elements', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse([1, 2, 3])).toThrow();
});

it('throws on non-empty object', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse({ key: 'value' })).toThrow();
});

it('throws on object with properties', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse({ a: 1, b: 2 })).toThrow();
});

// Edge cases for whitespace
it('throws on whitespace string', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse('   ')).toThrow();
});

it('throws on tab string', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse('\t')).toThrow();
});

it('throws on newline string', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse('\n')).toThrow();
});

// Edge cases for special numbers
it('throws on NaN', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse(NaN)).toThrow();
});

it('throws on Infinity', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse(Infinity)).toThrow();
});

it('throws on -Infinity', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse(-Infinity)).toThrow();
});

// Edge cases for arrays with falsy values
it('throws on array with single null', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse([null])).toThrow();
});

it('throws on array with single 0', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse([0])).toThrow();
});

it('throws on array with single false', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse([false])).toThrow();
});

it('throws on array with single empty string', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse([''])).toThrow();
});

// Edge cases for objects with falsy values
it('throws on object with null value', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse({ key: null })).toThrow();
});

it('throws on object with 0 value', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse({ key: 0 })).toThrow();
});

it('throws on object with false value', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse({ key: false })).toThrow();
});

it('throws on object with empty string value', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse({ key: '' })).toThrow();
});

// undefined to null
it('correctly coerces undefined to null', () => {
  const schema = canonize(z.null());
  expect(schema.parse(undefined)).toBe(null);
});

// BigInt(0n) to null
it('correctly coerces BigInt 0n to null', () => {
  const schema = canonize(z.null());
  expect(schema.parse(0n)).toBe(null);
});

it('throws on non-zero BigInt', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse(1n)).toThrow();
});

it('throws on negative BigInt', () => {
  const schema = canonize(z.null());
  expect(() => schema.parse(-1n)).toThrow();
});

// String "null" to null
it('correctly coerces string "null" to null', () => {
  const schema = canonize(z.null());
  expect(schema.parse('null')).toBe(null);
});

it('correctly coerces uppercase "NULL" to null', () => {
  const schema = canonize(z.null());
  expect(schema.parse('NULL')).toBe(null);
});

it('correctly coerces mixed case "Null" to null', () => {
  const schema = canonize(z.null());
  expect(schema.parse('Null')).toBe(null);
});

// String "undefined" to null
it('correctly coerces string "undefined" to null', () => {
  const schema = canonize(z.null());
  expect(schema.parse('undefined')).toBe(null);
});

// Objects with null prototype
it('correctly coerces Object.create(null) to null', () => {
  const schema = canonize(z.null());
  expect(schema.parse(Object.create(null))).toBe(null);
});

// Frozen/sealed empty objects
it('correctly coerces frozen empty object to null', () => {
  const schema = canonize(z.null());
  const frozen = Object.freeze({});
  expect(schema.parse(frozen)).toBe(null);
});

it('correctly coerces sealed empty object to null', () => {
  const schema = canonize(z.null());
  const sealed = Object.seal({});
  expect(schema.parse(sealed)).toBe(null);
});
