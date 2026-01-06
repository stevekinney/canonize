import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// z.any() - allows anything, passes through
it('correctly parses string with z.any()', () => {
  const schema = canonize(z.any());
  expect(schema.parse('hello')).toBe('hello');
});

it('correctly parses number with z.any()', () => {
  const schema = canonize(z.any());
  expect(schema.parse(42)).toBe(42);
});

it('correctly parses boolean with z.any()', () => {
  const schema = canonize(z.any());
  expect(schema.parse(true)).toBe(true);
});

it('correctly parses null with z.any()', () => {
  const schema = canonize(z.any());
  expect(schema.parse(null)).toBe(null);
});

it('correctly parses undefined with z.any()', () => {
  const schema = canonize(z.any());
  expect(schema.parse(undefined)).toBe(undefined);
});

it('correctly parses array with z.any()', () => {
  const schema = canonize(z.any());
  expect(schema.parse([1, 2, 3])).toEqual([1, 2, 3]);
});

it('correctly parses object with z.any()', () => {
  const schema = canonize(z.any());
  expect(schema.parse({ key: 'value' })).toEqual({ key: 'value' });
});

it('correctly parses Symbol with z.any()', () => {
  const schema = canonize(z.any());
  const sym = Symbol('test');
  expect(schema.parse(sym)).toBe(sym);
});

it('correctly parses function with z.any()', () => {
  const schema = canonize(z.any());
  const fn = () => 'hello';
  expect(schema.parse(fn)).toBe(fn);
});

it('correctly parses BigInt with z.any()', () => {
  const schema = canonize(z.any());
  expect(schema.parse(42n)).toBe(42n);
});

it('correctly parses Date with z.any()', () => {
  const schema = canonize(z.any());
  const date = new Date();
  expect(schema.parse(date)).toBe(date);
});

it('correctly parses NaN with z.any()', () => {
  const schema = canonize(z.any());
  expect(Number.isNaN(schema.parse(NaN))).toBe(true);
});

// z.unknown() - similar to any but more type-safe
it('correctly parses string with z.unknown()', () => {
  const schema = canonize(z.unknown());
  expect(schema.parse('hello')).toBe('hello');
});

it('correctly parses number with z.unknown()', () => {
  const schema = canonize(z.unknown());
  expect(schema.parse(42)).toBe(42);
});

it('correctly parses boolean with z.unknown()', () => {
  const schema = canonize(z.unknown());
  expect(schema.parse(true)).toBe(true);
});

it('correctly parses null with z.unknown()', () => {
  const schema = canonize(z.unknown());
  expect(schema.parse(null)).toBe(null);
});

it('correctly parses undefined with z.unknown()', () => {
  const schema = canonize(z.unknown());
  expect(schema.parse(undefined)).toBe(undefined);
});

it('correctly parses array with z.unknown()', () => {
  const schema = canonize(z.unknown());
  expect(schema.parse([1, 2, 3])).toEqual([1, 2, 3]);
});

it('correctly parses object with z.unknown()', () => {
  const schema = canonize(z.unknown());
  expect(schema.parse({ key: 'value' })).toEqual({ key: 'value' });
});

// z.never() - nothing should pass
it('throws on any value with z.never()', () => {
  const schema = canonize(z.never());
  expect(() => schema.parse('anything')).toThrow();
});

it('throws on number with z.never()', () => {
  const schema = canonize(z.never());
  expect(() => schema.parse(42)).toThrow();
});

it('throws on null with z.never()', () => {
  const schema = canonize(z.never());
  expect(() => schema.parse(null)).toThrow();
});

it('throws on undefined with z.never()', () => {
  const schema = canonize(z.never());
  expect(() => schema.parse(undefined)).toThrow();
});

// Zod wrappers for z.any()
it('correctly handles optional z.any()', () => {
  const schema = canonize(z.any().optional());
  expect(schema.parse(undefined)).toBe(undefined);
  expect(schema.parse(42)).toBe(42);
});

it('correctly handles nullable z.any()', () => {
  const schema = canonize(z.any().nullable());
  expect(schema.parse(null)).toBe(null);
  expect(schema.parse('hello')).toBe('hello');
});
