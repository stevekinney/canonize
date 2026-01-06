import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// From NaN - pass through
it('correctly parses NaN', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse(NaN))).toBe(true);
});

// From strings
it('correctly coerces "NaN" string to NaN', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse('NaN'))).toBe(true);
});

it('correctly coerces "nan" string to NaN', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse('nan'))).toBe(true);
});

it('correctly coerces invalid number string to NaN', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse('not a number'))).toBe(true);
});

// From undefined and null
it('correctly coerces undefined to NaN', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse(undefined))).toBe(true);
});

it('throws on null (null becomes 0, not NaN)', () => {
  const schema = canonize(z.nan());
  expect(() => schema.parse(null)).toThrow();
});

// From arrays
it('correctly coerces empty array to NaN', () => {
  const schema = canonize(z.nan());
  // Empty array coerces to 0 in JavaScript, not NaN, so this should throw
  expect(() => schema.parse([])).toThrow();
});

it('correctly coerces array with multiple elements to NaN', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse([1, 2, 3]))).toBe(true);
});

// From objects
it('correctly coerces empty object to NaN', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse({}))).toBe(true);
});

it('correctly coerces object to NaN', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse({ key: 'value' }))).toBe(true);
});

// From invalid operations
it('correctly coerces result of 0/0 to NaN', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse(0 / 0))).toBe(true);
});

it('correctly coerces Infinity - Infinity to NaN', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse(Infinity - Infinity))).toBe(true);
});

// Throws on actual numbers
it('throws on valid number', () => {
  const schema = canonize(z.nan());
  expect(() => schema.parse(42)).toThrow();
});

it('throws on zero', () => {
  const schema = canonize(z.nan());
  expect(() => schema.parse(0)).toThrow();
});

it('throws on Infinity', () => {
  const schema = canonize(z.nan());
  expect(() => schema.parse(Infinity)).toThrow();
});

// Zod wrappers
it('correctly handles optional NaN with value', () => {
  const schema = canonize(z.nan().optional());
  expect(Number.isNaN(schema.parse(NaN))).toBe(true);
});

it('correctly handles optional NaN with undefined', () => {
  const schema = canonize(z.nan().optional());
  expect(schema.parse(undefined)).toBe(undefined);
});

it('correctly handles nullable NaN with null', () => {
  const schema = canonize(z.nan().nullable());
  expect(schema.parse(null)).toBe(null);
});
