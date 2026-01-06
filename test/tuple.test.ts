import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// Basic tuples
const StringNumberTuple = z.tuple([z.string(), z.number()]);
const ThreeElementTuple = z.tuple([z.string(), z.number(), z.boolean()]);

// From arrays - exact match
it('correctly parses valid string-number tuple', () => {
  const schema = canonize(StringNumberTuple);
  expect(schema.parse(['hello', 42])).toEqual(['hello', 42]);
});

it('correctly parses valid 3-element tuple', () => {
  const schema = canonize(ThreeElementTuple);
  expect(schema.parse(['hello', 42, true])).toEqual(['hello', 42, true]);
});

// From arrays - with coercion
it('correctly coerces elements in string-number tuple', () => {
  const schema = canonize(StringNumberTuple);
  expect(schema.parse([123, '42'])).toEqual(['123', 42]);
});

it('correctly coerces all elements in 3-element tuple', () => {
  const schema = canonize(ThreeElementTuple);
  expect(schema.parse([456, '42', 1])).toEqual(['456', 42, true]);
});

it('correctly coerces boolean strings in tuple', () => {
  const schema = canonize(ThreeElementTuple);
  expect(schema.parse(['hello', '99', 'true'])).toEqual(['hello', 99, true]);
});

// From arrays - wrong length
it('throws on array shorter than tuple', () => {
  const schema = canonize(StringNumberTuple);
  expect(() => schema.parse(['hello'])).toThrow();
});

it('correctly handles extra elements (ignores them)', () => {
  const schema = canonize(StringNumberTuple);
  expect(schema.parse(['hello', 42, 'extra'])).toEqual(['hello', 42]);
});

// From objects - array-like conversion
it('correctly coerces array-like object to tuple', () => {
  const schema = canonize(StringNumberTuple);
  expect(schema.parse({ 0: 'hello', 1: 42, length: 2 })).toEqual(['hello', 42]);
});

it('correctly coerces and converts array-like elements', () => {
  const schema = canonize(StringNumberTuple);
  expect(schema.parse({ 0: 123, 1: '99', length: 2 })).toEqual(['123', 99]);
});

// From objects - key-value pairs
it('correctly coerces object with numeric keys to tuple', () => {
  const schema = canonize(StringNumberTuple);
  expect(schema.parse({ 0: 'test', 1: 100 })).toEqual(['test', 100]);
});

// From strings - JSON parsing
it('correctly parses JSON array string to tuple', () => {
  const schema = canonize(StringNumberTuple);
  expect(schema.parse('["hello", 42]')).toEqual(['hello', 42]);
});

it('correctly parses and coerces JSON string to tuple', () => {
  const schema = canonize(StringNumberTuple);
  expect(schema.parse('[123, "99"]')).toEqual(['123', 99]);
});

it('throws on invalid JSON string', () => {
  const schema = canonize(StringNumberTuple);
  expect(() => schema.parse('not json')).toThrow();
});

// From strings - comma-separated
it('correctly parses comma-separated string to tuple', () => {
  const schema = canonize(StringNumberTuple);
  expect(schema.parse('hello,42')).toEqual(['hello', 42]);
});

it('correctly parses CSV with spaces to tuple', () => {
  const schema = canonize(StringNumberTuple);
  expect(schema.parse('hello, 99')).toEqual(['hello', 99]);
});

// Nested tuples
const NestedTuple = z.tuple([z.string(), z.tuple([z.number(), z.boolean()])]);

it('correctly parses nested tuple', () => {
  const schema = canonize(NestedTuple);
  expect(schema.parse(['hello', [42, true]])).toEqual(['hello', [42, true]]);
});

it('correctly coerces elements in nested tuple', () => {
  const schema = canonize(NestedTuple);
  expect(schema.parse([123, ['99', 1]])).toEqual(['123', [99, true]]);
});

it('correctly coerces nested tuple from JSON', () => {
  const schema = canonize(NestedTuple);
  expect(schema.parse('["test", [42, true]]')).toEqual(['test', [42, true]]);
});

// Tuples with objects
const TupleWithObject = z.tuple([z.string(), z.object({ value: z.number() })]);

it('correctly parses tuple with object element', () => {
  const schema = canonize(TupleWithObject);
  expect(schema.parse(['hello', { value: 42 }])).toEqual(['hello', { value: 42 }]);
});

it('correctly coerces object properties in tuple', () => {
  const schema = canonize(TupleWithObject);
  expect(schema.parse([123, { value: '99' }])).toEqual(['123', { value: 99 }]);
});

it('correctly parses tuple with object from JSON', () => {
  const schema = canonize(TupleWithObject);
  expect(schema.parse('["test", {"value": 42}]')).toEqual(['test', { value: 42 }]);
});

// Tuples with null and undefined
const TupleWithNull = z.tuple([z.string(), z.number(), z.null()]);

it('correctly parses tuple with null element', () => {
  const schema = canonize(TupleWithNull);
  expect(schema.parse(['hello', 42, null])).toEqual(['hello', 42, null]);
});

it('correctly coerces empty string to null in tuple', () => {
  const schema = canonize(TupleWithNull);
  expect(schema.parse(['hello', 42, ''])).toEqual(['hello', 42, null]);
});

it('correctly coerces 0 to null in tuple', () => {
  const schema = canonize(TupleWithNull);
  expect(schema.parse(['hello', 42, 0])).toEqual(['hello', 42, null]);
});

// Tuples with dates
const TupleWithDate = z.tuple([z.string(), z.date()]);

it('correctly parses tuple with Date element', () => {
  const schema = canonize(TupleWithDate);
  const date = new Date('2024-01-15');
  expect(schema.parse(['hello', date])).toEqual(['hello', date]);
});

it('correctly coerces ISO string to Date in tuple', () => {
  const schema = canonize(TupleWithDate);
  const result = schema.parse(['test', '2024-01-15T10:30:00.000Z']);
  expect(result[0]).toBe('test');
  expect(result[1]).toBeInstanceOf(Date);
});

it('correctly coerces timestamp to Date in tuple', () => {
  const schema = canonize(TupleWithDate);
  const result = schema.parse(['hello', 1609459200000]);
  expect(result[1]).toEqual(new Date(1609459200000));
});

// Tuples with BigInt
const TupleWithBigInt = z.tuple([z.string(), z.bigint()]);

it('correctly parses tuple with BigInt element', () => {
  const schema = canonize(TupleWithBigInt);
  expect(schema.parse(['hello', 42n])).toEqual(['hello', 42n]);
});

it('correctly coerces number to BigInt in tuple', () => {
  const schema = canonize(TupleWithBigInt);
  expect(schema.parse(['test', 99])).toEqual(['test', 99n]);
});

it('correctly coerces string to BigInt in tuple', () => {
  const schema = canonize(TupleWithBigInt);
  expect(schema.parse(['hello', '9007199254740992'])).toEqual(['hello', 9007199254740992n]);
});

// Single element tuple
const SingleTuple = z.tuple([z.string()]);

it('correctly parses single element tuple', () => {
  const schema = canonize(SingleTuple);
  expect(schema.parse(['hello'])).toEqual(['hello']);
});

it('correctly coerces to single element tuple', () => {
  const schema = canonize(SingleTuple);
  expect(schema.parse([123])).toEqual(['123']);
});

// Empty tuple
const EmptyTuple = z.tuple([]);

it('correctly parses empty tuple', () => {
  const schema = canonize(EmptyTuple);
  expect(schema.parse([])).toEqual([]);
});

it('correctly coerces empty string to empty tuple', () => {
  const schema = canonize(EmptyTuple);
  expect(schema.parse('')).toEqual([]);
});

it('correctly coerces null to empty tuple', () => {
  const schema = canonize(EmptyTuple);
  expect(schema.parse(null)).toEqual([]);
});

// Tuples with enums
const TupleWithEnum = z.tuple([z.string(), z.enum(['red', 'green', 'blue'])]);

it('correctly parses tuple with enum element', () => {
  const schema = canonize(TupleWithEnum);
  expect(schema.parse(['color', 'red'])).toEqual(['color', 'red']);
});

it('correctly coerces case-insensitive enum in tuple', () => {
  const schema = canonize(TupleWithEnum);
  expect(schema.parse(['color', 'RED'])).toEqual(['color', 'red']);
});

it('correctly coerces enum index in tuple', () => {
  const schema = canonize(TupleWithEnum);
  expect(schema.parse(['color', 0])).toEqual(['color', 'red']);
});
