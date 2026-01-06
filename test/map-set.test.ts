import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// Map schemas
const StringNumberMap = z.map(z.string(), z.number());
const NumberStringMap = z.map(z.number(), z.string());

// From Map - pass through with element coercion
it('correctly parses valid string-number Map', () => {
  const schema = canonize(StringNumberMap);
  const map = new Map([
    ['a', 1],
    ['b', 2],
    ['c', 3],
  ]);
  expect(schema.parse(map)).toEqual(map);
});

it('correctly coerces Map values', () => {
  const schema = canonize(StringNumberMap);
  const map = new Map([
    ['a', '1'],
    ['b', '2'],
  ]);
  const result = schema.parse(map);
  expect(result.get('a')).toBe(1);
  expect(result.get('b')).toBe(2);
});

it('correctly coerces Map keys', () => {
  const schema = canonize(NumberStringMap);
  const map = new Map([
    ['1', 'a'],
    ['2', 'b'],
  ]);
  const result = schema.parse(map);
  expect(result.get(1)).toBe('a');
  expect(result.get(2)).toBe('b');
});

it('correctly coerces both keys and values in Map', () => {
  const schema = canonize(StringNumberMap);
  const map = new Map([
    [123, '42'],
    [456, true],
  ]);
  const result = schema.parse(map);
  expect(result.get('123')).toBe(42);
  expect(result.get('456')).toBe(1);
});

it('correctly handles empty Map', () => {
  const schema = canonize(StringNumberMap);
  const map = new Map();
  expect(schema.parse(map)).toEqual(map);
});

// From objects - convert to Map
it('correctly coerces object to Map', () => {
  const schema = canonize(StringNumberMap);
  const result = schema.parse({ a: 1, b: 2, c: 3 });
  expect(result).toBeInstanceOf(Map);
  expect(result.get('a')).toBe(1);
  expect(result.get('b')).toBe(2);
  expect(result.get('c')).toBe(3);
});

it('correctly coerces and converts object to Map', () => {
  const schema = canonize(StringNumberMap);
  const result = schema.parse({ x: '42', y: true });
  expect(result.get('x')).toBe(42);
  expect(result.get('y')).toBe(1);
});

it('correctly coerces empty object to empty Map', () => {
  const schema = canonize(StringNumberMap);
  const result = schema.parse({});
  expect(result).toBeInstanceOf(Map);
  expect(result.size).toBe(0);
});

// From arrays - array of key-value pairs
it('correctly coerces array of pairs to Map', () => {
  const schema = canonize(StringNumberMap);
  const result = schema.parse([
    ['a', 1],
    ['b', 2],
    ['c', 3],
  ]);
  expect(result).toBeInstanceOf(Map);
  expect(result.get('a')).toBe(1);
  expect(result.get('b')).toBe(2);
  expect(result.get('c')).toBe(3);
});

it('correctly coerces and converts array pairs', () => {
  const schema = canonize(StringNumberMap);
  const result = schema.parse([
    [123, '42'],
    [456, true],
  ]);
  expect(result.get('123')).toBe(42);
  expect(result.get('456')).toBe(1);
});

it('correctly coerces empty array to empty Map', () => {
  const schema = canonize(StringNumberMap);
  const result = schema.parse([]);
  expect(result).toBeInstanceOf(Map);
  expect(result.size).toBe(0);
});

// Set schemas
const NumberSet = z.set(z.number());
const StringSet = z.set(z.string());
const BooleanSet = z.set(z.boolean());

// From Set - pass through with element coercion
it('correctly parses valid number Set', () => {
  const schema = canonize(NumberSet);
  const set = new Set([1, 2, 3]);
  expect(schema.parse(set)).toEqual(set);
});

it('correctly coerces Set elements', () => {
  const schema = canonize(NumberSet);
  const set = new Set(['1', '2', '3']);
  const result = schema.parse(set);
  expect(result.has(1)).toBe(true);
  expect(result.has(2)).toBe(true);
  expect(result.has(3)).toBe(true);
});

it('correctly coerces boolean Set elements', () => {
  const schema = canonize(BooleanSet);
  const set = new Set([1, 0, 'true', 'false']);
  const result = schema.parse(set);
  expect(result.has(true)).toBe(true);
  expect(result.has(false)).toBe(true);
  expect(result.size).toBe(2); // deduplicates to true and false
});

it('correctly handles empty Set', () => {
  const schema = canonize(NumberSet);
  const set = new Set();
  expect(schema.parse(set)).toEqual(set);
});

// From arrays - convert to Set
it('correctly coerces array to Set', () => {
  const schema = canonize(NumberSet);
  const result = schema.parse([1, 2, 3, 2, 1]);
  expect(result).toBeInstanceOf(Set);
  expect(result.size).toBe(3);
  expect(result.has(1)).toBe(true);
  expect(result.has(2)).toBe(true);
  expect(result.has(3)).toBe(true);
});

it('correctly coerces and converts array to Set', () => {
  const schema = canonize(NumberSet);
  const result = schema.parse(['1', '2', '3', true, false]);
  expect(result.has(1)).toBe(true);
  expect(result.has(2)).toBe(true);
  expect(result.has(3)).toBe(true);
  expect(result.has(0)).toBe(true);
});

it('correctly coerces empty array to empty Set', () => {
  const schema = canonize(NumberSet);
  const result = schema.parse([]);
  expect(result).toBeInstanceOf(Set);
  expect(result.size).toBe(0);
});

// From strings - comma-separated
it('correctly coerces comma-separated string to Set', () => {
  const schema = canonize(NumberSet);
  const result = schema.parse('1,2,3');
  expect(result).toBeInstanceOf(Set);
  expect(result.has(1)).toBe(true);
  expect(result.has(2)).toBe(true);
  expect(result.has(3)).toBe(true);
});

it('correctly coerces string to Set with deduplication', () => {
  const schema = canonize(StringSet);
  const result = schema.parse('a,b,a,c,b');
  expect(result.size).toBe(3);
  expect(result.has('a')).toBe(true);
  expect(result.has('b')).toBe(true);
  expect(result.has('c')).toBe(true);
});

it('correctly parses JSON array string to Set', () => {
  const schema = canonize(NumberSet);
  const result = schema.parse('[1]');
  expect(result).toBeInstanceOf(Set);
  expect(result.has(1)).toBe(true);
});

// From objects - values to Set
it('correctly coerces object values to Set', () => {
  const schema = canonize(NumberSet);
  const result = schema.parse({ a: 1, b: 2, c: 3, d: 2 });
  expect(result).toBeInstanceOf(Set);
  expect(result.size).toBe(3);
  expect(result.has(1)).toBe(true);
  expect(result.has(2)).toBe(true);
  expect(result.has(3)).toBe(true);
});

it('correctly coerces and converts object values to Set', () => {
  const schema = canonize(NumberSet);
  const result = schema.parse({ a: '42', b: true, c: false });
  expect(result.has(42)).toBe(true);
  expect(result.has(1)).toBe(true);
  expect(result.has(0)).toBe(true);
});

// Map with object keys and values
const ObjectMap = z.map(z.string(), z.object({ name: z.string(), age: z.number() }));

it('correctly parses Map with object values', () => {
  const schema = canonize(ObjectMap);
  const map = new Map([
    ['person1', { name: 'Alice', age: 30 }],
    ['person2', { name: 'Bob', age: 25 }],
  ]);
  expect(schema.parse(map)).toEqual(map);
});

it('correctly coerces Map with object value properties', () => {
  const schema = canonize(ObjectMap);
  const map = new Map([
    ['person1', { name: 123, age: '30' }],
    ['person2', { name: 'Bob', age: '25' }],
  ]);
  const result = schema.parse(map);
  const person1 = result.get('person1');
  expect(person1).toEqual({ name: '123', age: 30 });
});

// Set with object elements
const ObjectSet = z.set(z.object({ id: z.number(), name: z.string() }));

it('correctly parses Set with object elements', () => {
  const schema = canonize(ObjectSet);
  const set = new Set([
    { id: 1, name: 'Alice' },
    { id: 2, name: 'Bob' },
  ]);
  const result = schema.parse(set);
  expect(result.size).toBe(2);
});

it('correctly coerces Set with object element properties', () => {
  const schema = canonize(ObjectSet);
  const set = new Set([
    { id: '1', name: 123 },
    { id: '2', name: 456 },
  ]);
  const result = schema.parse(set);
  const arr = Array.from(result);
  expect(arr[0]).toEqual({ id: 1, name: '123' });
  expect(arr[1]).toEqual({ id: 2, name: '456' });
});

// Map with Date values
const DateMap = z.map(z.string(), z.date());

it('correctly parses Map with Date values', () => {
  const schema = canonize(DateMap);
  const date1 = new Date('2024-01-15');
  const date2 = new Date('2024-02-20');
  const map = new Map([
    ['start', date1],
    ['end', date2],
  ]);
  expect(schema.parse(map)).toEqual(map);
});

it('correctly coerces ISO strings to Dates in Map', () => {
  const schema = canonize(DateMap);
  const map = new Map([
    ['start', '2024-01-15T10:30:00.000Z'],
    ['end', '2024-02-20T15:45:00.000Z'],
  ]);
  const result = schema.parse(map);
  expect(result.get('start')).toBeInstanceOf(Date);
  expect(result.get('end')).toBeInstanceOf(Date);
});

// Set with Date elements
const DateSet = z.set(z.date());

it('correctly parses Set with Date elements', () => {
  const schema = canonize(DateSet);
  const date1 = new Date('2024-01-15');
  const date2 = new Date('2024-02-20');
  const set = new Set([date1, date2]);
  expect(schema.parse(set)).toEqual(set);
});

it('correctly coerces ISO strings to Dates in Set', () => {
  const schema = canonize(DateSet);
  const set = new Set(['2024-01-15T10:30:00.000Z', '2024-02-20T15:45:00.000Z']);
  const result = schema.parse(set);
  const arr = Array.from(result);
  expect(arr[0]).toBeInstanceOf(Date);
  expect(arr[1]).toBeInstanceOf(Date);
});

// Map with BigInt
const BigIntMap = z.map(z.string(), z.bigint());

it('correctly parses Map with BigInt values', () => {
  const schema = canonize(BigIntMap);
  const map = new Map([
    ['a', 42n],
    ['b', 99n],
  ]);
  expect(schema.parse(map)).toEqual(map);
});

it('correctly coerces numbers to BigInt in Map', () => {
  const schema = canonize(BigIntMap);
  const map = new Map([
    ['a', 42],
    ['b', 99],
  ]);
  const result = schema.parse(map);
  expect(result.get('a')).toBe(42n);
  expect(result.get('b')).toBe(99n);
});

// Set with BigInt
const BigIntSet = z.set(z.bigint());

it('correctly parses Set with BigInt elements', () => {
  const schema = canonize(BigIntSet);
  const set = new Set([42n, 99n, 123n]);
  expect(schema.parse(set)).toEqual(set);
});

it('correctly coerces numbers to BigInt in Set', () => {
  const schema = canonize(BigIntSet);
  const set = new Set([42, 99, 123]);
  const result = schema.parse(set);
  expect(result.has(42n)).toBe(true);
  expect(result.has(99n)).toBe(true);
  expect(result.has(123n)).toBe(true);
});

// Nested Map
const NestedMap = z.map(z.string(), z.map(z.string(), z.number()));

it('correctly parses nested Map', () => {
  const schema = canonize(NestedMap);
  const inner1 = new Map([
    ['x', 1],
    ['y', 2],
  ]);
  const inner2 = new Map([
    ['a', 10],
    ['b', 20],
  ]);
  const outer = new Map([
    ['first', inner1],
    ['second', inner2],
  ]);
  expect(schema.parse(outer)).toEqual(outer);
});

it('correctly coerces nested Map values', () => {
  const schema = canonize(NestedMap);
  const outer = new Map([
    ['first', new Map([['x', '1']])],
    ['second', new Map([['a', true]])],
  ]);
  const result = schema.parse(outer);
  expect(result.get('first')?.get('x')).toBe(1);
  expect(result.get('second')?.get('a')).toBe(1);
});

// Nested Set
const NestedSet = z.set(z.set(z.number()));

it('correctly parses nested Set', () => {
  const schema = canonize(NestedSet);
  const inner1 = new Set([1, 2, 3]);
  const inner2 = new Set([4, 5, 6]);
  const outer = new Set([inner1, inner2]);
  const result = schema.parse(outer);
  expect(result.size).toBe(2);
});

it('correctly coerces nested Set elements', () => {
  const schema = canonize(NestedSet);
  const inner = new Set(['1', '2', '3']);
  const outer = new Set([inner]);
  const result = schema.parse(outer);
  const innerResult = Array.from(result)[0];
  expect(innerResult.has(1)).toBe(true);
  expect(innerResult.has(2)).toBe(true);
  expect(innerResult.has(3)).toBe(true);
});

// Error cases - Map from non-pair array
it('throws on non-pair array to Map', () => {
  const schema = canonize(StringNumberMap);
  expect(() => schema.parse([1, 2, 3])).toThrow();
});

it('throws on array with mixed pair/non-pair elements', () => {
  const schema = canonize(StringNumberMap);
  expect(() => schema.parse([['a', 1], 'not a pair'])).toThrow();
});

it('throws on array with wrong length pairs', () => {
  const schema = canonize(StringNumberMap);
  expect(() => schema.parse([['a', 1, 'extra']])).toThrow();
});

// Map from JSON string
it('correctly parses JSON string to Map', () => {
  const schema = canonize(StringNumberMap);
  const result = schema.parse('{"a":1,"b":2,"c":3}');
  expect(result).toBeInstanceOf(Map);
  expect(result.get('a')).toBe(1);
  expect(result.get('b')).toBe(2);
  expect(result.get('c')).toBe(3);
});

it('correctly coerces values from JSON string to Map', () => {
  const schema = canonize(StringNumberMap);
  const result = schema.parse('{"x":"42","y":"99"}');
  expect(result.get('x')).toBe(42);
  expect(result.get('y')).toBe(99);
});

// Error cases - Map from invalid string
it('throws on invalid JSON string to Map', () => {
  const schema = canonize(StringNumberMap);
  expect(() => schema.parse('not json')).toThrow();
});

it('throws on JSON array string to Map', () => {
  const schema = canonize(StringNumberMap);
  expect(() => schema.parse('[1,2,3]')).toThrow();
});

it('throws on empty string to Map', () => {
  const schema = canonize(StringNumberMap);
  expect(() => schema.parse('')).toThrow();
});

// Error cases - Set from invalid string
it('throws on invalid string to Set', () => {
  const schema = canonize(NumberSet);
  expect(() => schema.parse('not csv or json')).toThrow();
});

it('throws on JSON object string to Set', () => {
  const schema = canonize(NumberSet);
  expect(() => schema.parse('{"a":1}')).toThrow();
});

it('throws on malformed JSON array string to Set', () => {
  const schema = canonize(NumberSet);
  expect(() => schema.parse('[not json]')).toThrow();
});
