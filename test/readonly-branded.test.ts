import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// Readonly objects
const ReadonlyUser = z.object({ name: z.string(), age: z.number() }).readonly();

it('correctly parses readonly object', () => {
  const schema = canonize(ReadonlyUser);
  const result = schema.parse({ name: 'Alice', age: 30 });
  expect(result).toEqual({ name: 'Alice', age: 30 });
});

it('correctly coerces readonly object properties', () => {
  const schema = canonize(ReadonlyUser);
  const result = schema.parse({ name: 123, age: '30' });
  expect(result).toEqual({ name: '123', age: 30 });
});

it('freezes readonly object result', () => {
  const schema = canonize(ReadonlyUser);
  const result = schema.parse({ name: 'Alice', age: 30 });
  expect(Object.isFrozen(result)).toBe(true);
});

it('throws when trying to mutate readonly object', () => {
  const schema = canonize(ReadonlyUser);
  const result = schema.parse({ name: 'Alice', age: 30 });
  expect(() => {
    (result as any).name = 'Bob';
  }).toThrow();
});

// Readonly arrays
const ReadonlyNumbers = z.array(z.number()).readonly();

it('correctly parses readonly array', () => {
  const schema = canonize(ReadonlyNumbers);
  expect(schema.parse([1, 2, 3])).toEqual([1, 2, 3]);
});

it('correctly coerces readonly array elements', () => {
  const schema = canonize(ReadonlyNumbers);
  expect(schema.parse(['1', '2', '3'])).toEqual([1, 2, 3]);
});

it('freezes readonly array result', () => {
  const schema = canonize(ReadonlyNumbers);
  const result = schema.parse([1, 2, 3]);
  expect(Object.isFrozen(result)).toBe(true);
});

// Readonly tuples
const ReadonlyTuple = z.tuple([z.string(), z.number()]).readonly();

it('correctly parses readonly tuple', () => {
  const schema = canonize(ReadonlyTuple);
  expect(schema.parse(['hello', 42])).toEqual(['hello', 42]);
});

it('correctly coerces readonly tuple elements', () => {
  const schema = canonize(ReadonlyTuple);
  expect(schema.parse([123, '42'])).toEqual(['123', 42]);
});

// Readonly Maps
const ReadonlyMap = z.map(z.string(), z.number()).readonly();

it('correctly parses readonly Map', () => {
  const schema = canonize(ReadonlyMap);
  const map = new Map([
    ['a', 1],
    ['b', 2],
  ]);
  const result = schema.parse(map);
  expect(result.get('a')).toBe(1);
  expect(result.get('b')).toBe(2);
});

it('correctly coerces readonly Map values', () => {
  const schema = canonize(ReadonlyMap);
  const map = new Map([
    ['a', '1'],
    ['b', '2'],
  ]);
  const result = schema.parse(map);
  expect(result.get('a')).toBe(1);
  expect(result.get('b')).toBe(2);
});

// Readonly Sets
const ReadonlySet = z.set(z.number()).readonly();

it('correctly parses readonly Set', () => {
  const schema = canonize(ReadonlySet);
  const set = new Set([1, 2, 3]);
  const result = schema.parse(set);
  expect(result.has(1)).toBe(true);
  expect(result.has(2)).toBe(true);
  expect(result.has(3)).toBe(true);
});

it('correctly coerces readonly Set elements', () => {
  const schema = canonize(ReadonlySet);
  const set = new Set(['1', '2', '3']);
  const result = schema.parse(set);
  expect(result.has(1)).toBe(true);
  expect(result.has(2)).toBe(true);
  expect(result.has(3)).toBe(true);
});

// Branded types
const UserId = z.string().brand<'UserId'>();
const Email = z.string().brand<'Email'>();

it('correctly parses branded string', () => {
  const schema = canonize(UserId);
  expect(schema.parse('user-123')).toBe('user-123');
});

it('correctly coerces to branded string', () => {
  const schema = canonize(UserId);
  expect(schema.parse(123)).toBe('123');
});

it('correctly parses different branded types', () => {
  const userSchema = canonize(UserId);
  const emailSchema = canonize(Email);

  expect(userSchema.parse('user-123')).toBe('user-123');
  expect(emailSchema.parse('test@example.com')).toBe('test@example.com');
});

// Branded numbers
const PositiveInt = z.number().int().positive().brand<'PositiveInt'>();

it('correctly parses branded number', () => {
  const schema = canonize(PositiveInt);
  expect(schema.parse(42)).toBe(42);
});

it('correctly coerces to branded number', () => {
  const schema = canonize(PositiveInt);
  expect(schema.parse('42')).toBe(42);
});

it('throws on invalid branded number', () => {
  const schema = canonize(PositiveInt);
  expect(() => schema.parse(-5)).toThrow();
});

// Branded objects
const Cat = z.object({ name: z.string(), meow: z.boolean() }).brand<'Cat'>();
const Dog = z.object({ name: z.string(), bark: z.boolean() }).brand<'Dog'>();

it('correctly parses branded object', () => {
  const schema = canonize(Cat);
  expect(schema.parse({ name: 'Whiskers', meow: true })).toEqual({
    name: 'Whiskers',
    meow: true,
  });
});

it('correctly coerces branded object properties', () => {
  const schema = canonize(Cat);
  expect(schema.parse({ name: 123, meow: 'yes' })).toEqual({
    name: '123',
    meow: true,
  });
});

// Readonly + branded combination
const ReadonlyUserId = z.string().brand<'UserId'>().readonly();

it('correctly parses readonly branded type', () => {
  const schema = canonize(ReadonlyUserId);
  const result = schema.parse('user-123');
  expect(result).toBe('user-123');
});

it('correctly coerces readonly branded type', () => {
  const schema = canonize(ReadonlyUserId);
  const result = schema.parse(456);
  expect(result).toBe('456');
});

// Zod wrappers
it('correctly handles optional readonly', () => {
  const schema = canonize(ReadonlyNumbers.optional());
  expect(schema.parse(undefined)).toBe(undefined);
  expect(schema.parse([1, 2, 3])).toEqual([1, 2, 3]);
});

it('correctly handles nullable readonly', () => {
  const schema = canonize(ReadonlyNumbers.nullable());
  expect(schema.parse(null)).toBe(null);
  expect(schema.parse([1, 2, 3])).toEqual([1, 2, 3]);
});

it('correctly handles optional branded', () => {
  const schema = canonize(UserId.optional());
  expect(schema.parse(undefined)).toBe(undefined);
  expect(schema.parse('user-123')).toBe('user-123');
});

it('correctly handles nullable branded', () => {
  const schema = canonize(UserId.nullable());
  expect(schema.parse(null)).toBe(null);
  expect(schema.parse('user-123')).toBe('user-123');
});
