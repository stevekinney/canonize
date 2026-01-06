import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// Basic records
const StringRecord = z.record(z.string(), z.string());
const NumberRecord = z.record(z.string(), z.number());
const BooleanRecord = z.record(z.string(), z.boolean());

// From objects - pass through with value coercion
it('correctly parses valid string record', () => {
  const schema = canonize(StringRecord);
  expect(schema.parse({ a: 'hello', b: 'world' })).toEqual({ a: 'hello', b: 'world' });
});

it('correctly parses valid number record', () => {
  const schema = canonize(NumberRecord);
  expect(schema.parse({ x: 1, y: 2, z: 3 })).toEqual({ x: 1, y: 2, z: 3 });
});

it('correctly coerces values in string record', () => {
  const schema = canonize(StringRecord);
  expect(schema.parse({ a: 123, b: true, c: null })).toEqual({
    a: '123',
    b: 'true',
    c: '',
  });
});

it('correctly coerces values in number record', () => {
  const schema = canonize(NumberRecord);
  expect(schema.parse({ a: '42', b: true, c: false })).toEqual({ a: 42, b: 1, c: 0 });
});

it('correctly coerces values in boolean record', () => {
  const schema = canonize(BooleanRecord);
  expect(schema.parse({ a: 1, b: 0, c: 'true' })).toEqual({ a: true, b: false, c: true });
});

// Empty records
it('correctly handles empty record', () => {
  const schema = canonize(StringRecord);
  expect(schema.parse({})).toEqual({});
});

// From arrays - array of key-value pairs
it('correctly coerces array of pairs to record', () => {
  const schema = canonize(NumberRecord);
  expect(
    schema.parse([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]),
  ).toEqual({ a: 1, b: 2, c: 3 });
});

it('correctly coerces and converts array of pairs', () => {
  const schema = canonize(NumberRecord);
  expect(
    schema.parse([
      ['x', '42'],
      ['y', true],
    ]),
  ).toEqual({ x: 42, y: 1 });
});

it('correctly handles empty array as empty record', () => {
  const schema = canonize(StringRecord);
  expect(schema.parse([])).toEqual({});
});

// From Map
it('correctly coerces Map to record', () => {
  const schema = canonize(NumberRecord);
  const map = new Map([
    ['a', 1],
    ['b', 2],
    ['c', 3],
  ]);
  expect(schema.parse(map)).toEqual({ a: 1, b: 2, c: 3 });
});

it('correctly coerces and converts Map values', () => {
  const schema = canonize(NumberRecord);
  const map = new Map([
    ['x', '42'],
    ['y', true],
  ]);
  expect(schema.parse(map)).toEqual({ x: 42, y: 1 });
});

it('correctly handles empty Map as empty record', () => {
  const schema = canonize(StringRecord);
  const map = new Map();
  expect(schema.parse(map)).toEqual({});
});

// From JSON strings
it('correctly parses JSON string to record', () => {
  const schema = canonize(NumberRecord);
  expect(schema.parse('{"a":1,"b":2,"c":3}')).toEqual({ a: 1, b: 2, c: 3 });
});

it('correctly parses and coerces JSON string', () => {
  const schema = canonize(NumberRecord);
  expect(schema.parse('{"x":"42","y":"99"}')).toEqual({ x: 42, y: 99 });
});

it('throws on invalid JSON string', () => {
  const schema = canonize(StringRecord);
  expect(() => schema.parse('not json')).toThrow();
});

// Keys with special characters
it('correctly handles keys with hyphens', () => {
  const schema = canonize(NumberRecord);
  expect(schema.parse({ 'my-key': 42, 'other-key': 99 })).toEqual({
    'my-key': 42,
    'other-key': 99,
  });
});

it('correctly handles keys with dots', () => {
  const schema = canonize(NumberRecord);
  expect(schema.parse({ 'my.key': 42 })).toEqual({ 'my.key': 42 });
});

it('correctly handles keys with spaces', () => {
  const schema = canonize(StringRecord);
  expect(schema.parse({ 'my key': 'value' })).toEqual({ 'my key': 'value' });
});

// Numeric keys
it('correctly handles numeric string keys', () => {
  const schema = canonize(StringRecord);
  expect(schema.parse({ '0': 'zero', '1': 'one', '2': 'two' })).toEqual({
    '0': 'zero',
    '1': 'one',
    '2': 'two',
  });
});

it('correctly handles numeric keys', () => {
  const schema = canonize(NumberRecord);
  expect(schema.parse({ 0: 10, 1: 20, 2: 30 })).toEqual({ 0: 10, 1: 20, 2: 30 });
});

// Records with object values
const ObjectRecord = z.record(z.string(), z.object({ name: z.string(), age: z.number() }));

it('correctly parses record with object values', () => {
  const schema = canonize(ObjectRecord);
  expect(
    schema.parse({
      person1: { name: 'Alice', age: 30 },
      person2: { name: 'Bob', age: 25 },
    }),
  ).toEqual({
    person1: { name: 'Alice', age: 30 },
    person2: { name: 'Bob', age: 25 },
  });
});

it('correctly coerces object value properties in record', () => {
  const schema = canonize(ObjectRecord);
  expect(
    schema.parse({
      person1: { name: 123, age: '30' },
      person2: { name: 'Bob', age: '25' },
    }),
  ).toEqual({
    person1: { name: '123', age: 30 },
    person2: { name: 'Bob', age: 25 },
  });
});

// Records with array values
const ArrayRecord = z.record(z.string(), z.array(z.number()));

it('correctly parses record with array values', () => {
  const schema = canonize(ArrayRecord);
  expect(
    schema.parse({
      a: [1, 2, 3],
      b: [4, 5, 6],
    }),
  ).toEqual({
    a: [1, 2, 3],
    b: [4, 5, 6],
  });
});

it('correctly coerces array elements in record', () => {
  const schema = canonize(ArrayRecord);
  expect(
    schema.parse({
      x: ['1', '2'],
      y: [true, false],
    }),
  ).toEqual({
    x: [1, 2],
    y: [1, 0],
  });
});

// Records with null values
it('correctly handles null values in record', () => {
  const NullableRecord = z.record(z.string(), z.nullable(z.string()));
  const schema = canonize(NullableRecord);
  expect(schema.parse({ a: 'hello', b: null, c: 'world' })).toEqual({
    a: 'hello',
    b: null,
    c: 'world',
  });
});

// Records with optional values
it('correctly handles optional values in record', () => {
  const OptionalRecord = z.record(z.string(), z.optional(z.number()));
  const schema = canonize(OptionalRecord);
  expect(schema.parse({ a: 42, b: undefined, c: 99 })).toEqual({
    a: 42,
    b: undefined,
    c: 99,
  });
});

// Object with null prototype
it('correctly coerces Object.create(null) to empty record', () => {
  const schema = canonize(StringRecord);
  expect(schema.parse(Object.create(null))).toEqual({});
});

it('correctly handles Object.create(null) with properties', () => {
  const schema = canonize(NumberRecord);
  const obj = Object.create(null);
  obj.a = 1;
  obj.b = 2;
  expect(schema.parse(obj)).toEqual({ a: 1, b: 2 });
});

// Frozen and sealed objects
it('correctly handles frozen objects', () => {
  const schema = canonize(NumberRecord);
  const frozen = Object.freeze({ a: 1, b: 2 });
  expect(schema.parse(frozen)).toEqual({ a: 1, b: 2 });
});

it('correctly handles sealed objects', () => {
  const schema = canonize(StringRecord);
  const sealed = Object.seal({ a: 'hello', b: 'world' });
  expect(schema.parse(sealed)).toEqual({ a: 'hello', b: 'world' });
});

// Records with getters
it('correctly evaluates getters in record', () => {
  const schema = canonize(NumberRecord);
  const obj = {
    a: 1,
    get b() {
      return 42;
    },
  };
  expect(schema.parse(obj)).toEqual({ a: 1, b: 42 });
});

it('correctly coerces getter values', () => {
  const schema = canonize(NumberRecord);
  const obj = {
    get value() {
      return '99';
    },
  };
  expect(schema.parse(obj)).toEqual({ value: 99 });
});

// Circular references
it('handles circular references in record gracefully', () => {
  const schema = canonize(z.record(z.string(), z.any()));
  const obj: any = { a: 1 };
  obj.self = obj;
  expect(() => schema.parse(obj)).toThrow();
});

// Non-enumerable properties
it('correctly ignores non-enumerable properties', () => {
  const schema = canonize(NumberRecord);
  const obj = { a: 1 };
  Object.defineProperty(obj, 'hidden', {
    value: 99,
    enumerable: false,
  });
  expect(schema.parse(obj)).toEqual({ a: 1 });
});

// Symbol keys
it('correctly ignores Symbol keys', () => {
  const schema = canonize(StringRecord);
  const sym = Symbol('test');
  const obj = {
    a: 'hello',
    [sym]: 'ignored',
  };
  expect(schema.parse(obj)).toEqual({ a: 'hello' });
});
