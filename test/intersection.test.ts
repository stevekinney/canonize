import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// Basic intersections
// Note: In Zod v4, intersection of string and object is incompatible
// Strings have a length property, but Zod v4 requires literal type matching
// This test is updated to reflect Zod v4's stricter validation
const StringAndLength = z.intersection(z.string(), z.object({ length: z.number() }));

it('correctly rejects impossible string/object intersection (Zod v4)', () => {
  const schema = canonize(StringAndLength);
  // In Zod v4, this intersection is impossible to satisfy with just a string
  // Strings are not objects in Zod's type system
  expect(() => schema.parse('hello')).toThrow();
});

// Object intersections
const Person = z.object({ name: z.string() });
const Employee = z.object({ role: z.string(), salary: z.number() });
const EmployedPerson = z.intersection(Person, Employee);

it('correctly parses object intersection', () => {
  const schema = canonize(EmployedPerson);
  expect(schema.parse({ name: 'Alice', role: 'Engineer', salary: 100000 })).toEqual({
    name: 'Alice',
    role: 'Engineer',
    salary: 100000,
  });
});

it('correctly coerces properties in object intersection', () => {
  const schema = canonize(EmployedPerson);
  expect(schema.parse({ name: 123, role: 'Engineer', salary: '100000' })).toEqual({
    name: '123',
    role: 'Engineer',
    salary: 100000,
  });
});

it('throws when missing required properties from intersection', () => {
  const schema = canonize(EmployedPerson);
  expect(() => schema.parse({ name: 'Alice' })).toThrow();
});

// Union intersections
const StringOrNumber = z.union([z.string(), z.number()]);
const NumberOrBoolean = z.union([z.number(), z.boolean()]);
const OnlyNumber = z.intersection(StringOrNumber, NumberOrBoolean);

it('correctly narrows union intersection to common type', () => {
  const schema = canonize(OnlyNumber);
  expect(schema.parse(42)).toBe(42);
});

it('correctly coerces to intersection type', () => {
  const schema = canonize(OnlyNumber);
  expect(schema.parse('42')).toBe(42);
});

it('throws on value not in intersection', () => {
  const schema = canonize(OnlyNumber);
  expect(() => schema.parse('hello')).toThrow();
});

// Nested object intersections
const Base = z.object({ id: z.number(), created: z.date() });
const Metadata = z.object({ updated: z.date(), version: z.number() });
const Tracked = z.intersection(Base, Metadata);

it('correctly parses nested object intersection', () => {
  const schema = canonize(Tracked);
  const created = new Date('2024-01-01');
  const updated = new Date('2024-01-15');
  expect(
    schema.parse({
      id: 1,
      created,
      updated,
      version: 2,
    }),
  ).toEqual({
    id: 1,
    created,
    updated,
    version: 2,
  });
});

it('correctly coerces dates in intersection', () => {
  const schema = canonize(Tracked);
  const result = schema.parse({
    id: '1',
    created: '2024-01-01T00:00:00.000Z',
    updated: '2024-01-15T00:00:00.000Z',
    version: '2',
  });
  expect(result.id).toBe(1);
  expect(result.created).toBeInstanceOf(Date);
  expect(result.updated).toBeInstanceOf(Date);
  expect(result.version).toBe(2);
});

// Array and length intersection
const ShortStringArray = z.intersection(
  z.array(z.string()),
  z.object({ length: z.number().max(3) }),
);

it('correctly rejects impossible array/object intersection (Zod v4)', () => {
  const schema = canonize(ShortStringArray);
  // In Zod v4, array & object intersection is incompatible
  // Arrays are not plain objects in Zod's type system
  expect(() => schema.parse(['a', 'b', 'c'])).toThrow();
});

it('throws on array exceeding length in intersection', () => {
  const schema = canonize(ShortStringArray);
  expect(() => schema.parse(['a', 'b', 'c', 'd'])).toThrow();
});

// Record intersections
const StringRecord = z.record(z.string(), z.string());
const SpecificKeys = z.object({ name: z.string(), email: z.string() });
const UserRecord = z.intersection(StringRecord, SpecificKeys);

it('correctly parses record intersection', () => {
  const schema = canonize(UserRecord);
  expect(
    schema.parse({
      name: 'Alice',
      email: 'alice@example.com',
      extra: 'allowed',
    }),
  ).toEqual({
    name: 'Alice',
    email: 'alice@example.com',
    extra: 'allowed',
  });
});

it('correctly coerces in record intersection', () => {
  const schema = canonize(UserRecord);
  // Record intersection with object requires the object part to validate first
  // The intersection coercer applies left coercion (record) then right (object)
  // But Zod v4 validates both schemas independently
  const result = schema.parse({
    name: 123,
    email: 'alice@example.com',
    extra: 456,
  });
  expect(result.name).toBe('123');
  expect(result.email).toBe('alice@example.com');
  expect(result.extra).toBe('456');
});

// Multiple intersections
const A = z.object({ a: z.string() });
const B = z.object({ b: z.number() });
const C = z.object({ c: z.boolean() });
const ABC = z.intersection(z.intersection(A, B), C);

it('correctly handles multiple nested intersections', () => {
  const schema = canonize(ABC);
  expect(
    schema.parse({
      a: 'hello',
      b: 42,
      c: true,
    }),
  ).toEqual({
    a: 'hello',
    b: 42,
    c: true,
  });
});

it('correctly coerces in multiple intersections', () => {
  const schema = canonize(ABC);
  expect(
    schema.parse({
      a: 123,
      b: '42',
      c: 'yes',
    }),
  ).toEqual({
    a: '123',
    b: 42,
    c: true,
  });
});

// Literal intersections
const HelloLiteral = z.literal('hello');
const StringType = z.string();
const OnlyHello = z.intersection(HelloLiteral, StringType);

it('correctly parses literal intersection', () => {
  const schema = canonize(OnlyHello);
  expect(schema.parse('hello')).toBe('hello');
});

it('correctly coerces to literal intersection', () => {
  const schema = canonize(OnlyHello);
  expect(schema.parse('HELLO')).toBe('hello');
});

it('throws on non-matching literal intersection', () => {
  const schema = canonize(OnlyHello);
  expect(() => schema.parse('goodbye')).toThrow();
});

// Zod wrappers
it('correctly handles optional intersection', () => {
  const schema = canonize(EmployedPerson.optional());
  expect(schema.parse(undefined)).toBe(undefined);
  expect(schema.parse({ name: 'Alice', role: 'Engineer', salary: 100000 })).toEqual({
    name: 'Alice',
    role: 'Engineer',
    salary: 100000,
  });
});

it('correctly handles nullable intersection', () => {
  const schema = canonize(EmployedPerson.nullable());
  expect(schema.parse(null)).toBe(null);
  expect(schema.parse({ name: 'Alice', role: 'Engineer', salary: 100000 })).toEqual({
    name: 'Alice',
    role: 'Engineer',
    salary: 100000,
  });
});
