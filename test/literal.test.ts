import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// String literals
const HelloLiteral = z.literal('hello');
const StatusLiteral = z.literal('success');

// From exact matches
it('correctly parses exact string literal match', () => {
  const schema = canonize(HelloLiteral);
  expect(schema.parse('hello')).toBe('hello');
});

it('correctly parses status literal', () => {
  const schema = canonize(StatusLiteral);
  expect(schema.parse('success')).toBe('success');
});

// From case variations
it('correctly coerces uppercase to lowercase literal', () => {
  const schema = canonize(HelloLiteral);
  expect(schema.parse('HELLO')).toBe('hello');
});

it('correctly coerces mixed case to literal', () => {
  const schema = canonize(HelloLiteral);
  expect(schema.parse('HeLLo')).toBe('hello');
});

it('correctly coerces case variation of status', () => {
  const schema = canonize(StatusLiteral);
  expect(schema.parse('SUCCESS')).toBe('success');
});

// From whitespace variations
it('correctly trims whitespace to match literal', () => {
  const schema = canonize(HelloLiteral);
  expect(schema.parse(' hello ')).toBe('hello');
});

it('correctly trims tab characters', () => {
  const schema = canonize(HelloLiteral);
  expect(schema.parse('\thello\t')).toBe('hello');
});

it('correctly trims newlines', () => {
  const schema = canonize(HelloLiteral);
  expect(schema.parse('\nhello\n')).toBe('hello');
});

// From non-matching strings
it('throws on non-matching string', () => {
  const schema = canonize(HelloLiteral);
  expect(() => schema.parse('goodbye')).toThrow();
});

it('throws on partial match', () => {
  const schema = canonize(HelloLiteral);
  expect(() => schema.parse('hello world')).toThrow();
});

it('throws on substring', () => {
  const schema = canonize(HelloLiteral);
  expect(() => schema.parse('hell')).toThrow();
});

// Number literals
const FortyTwoLiteral = z.literal(42);
const ZeroLiteral = z.literal(0);

it('correctly parses exact number literal match', () => {
  const schema = canonize(FortyTwoLiteral);
  expect(schema.parse(42)).toBe(42);
});

it('correctly parses zero literal', () => {
  const schema = canonize(ZeroLiteral);
  expect(schema.parse(0)).toBe(0);
});

it('correctly coerces string to number literal', () => {
  const schema = canonize(FortyTwoLiteral);
  expect(schema.parse('42')).toBe(42);
});

it('correctly coerces string to zero literal', () => {
  const schema = canonize(ZeroLiteral);
  expect(schema.parse('0')).toBe(0);
});

it('throws on non-matching number', () => {
  const schema = canonize(FortyTwoLiteral);
  expect(() => schema.parse(43)).toThrow();
});

it('throws on close but not exact number', () => {
  const schema = canonize(FortyTwoLiteral);
  expect(() => schema.parse(42.1)).toThrow();
});

// Boolean literals
const TrueLiteral = z.literal(true);
const FalseLiteral = z.literal(false);

it('correctly parses true literal', () => {
  const schema = canonize(TrueLiteral);
  expect(schema.parse(true)).toBe(true);
});

it('correctly parses false literal', () => {
  const schema = canonize(FalseLiteral);
  expect(schema.parse(false)).toBe(false);
});

it('correctly coerces "true" string to true literal', () => {
  const schema = canonize(TrueLiteral);
  expect(schema.parse('true')).toBe(true);
});

it('correctly coerces "false" string to false literal', () => {
  const schema = canonize(FalseLiteral);
  expect(schema.parse('false')).toBe(false);
});

it('correctly coerces 1 to true literal', () => {
  const schema = canonize(TrueLiteral);
  expect(schema.parse(1)).toBe(true);
});

it('correctly coerces 0 to false literal', () => {
  const schema = canonize(FalseLiteral);
  expect(schema.parse(0)).toBe(false);
});

it('throws when coercing false to true literal', () => {
  const schema = canonize(TrueLiteral);
  expect(() => schema.parse(false)).toThrow();
});

it('throws when coercing true to false literal', () => {
  const schema = canonize(FalseLiteral);
  expect(() => schema.parse(true)).toThrow();
});

// BigInt literals
const BigIntLiteral = z.literal(42n);

it('correctly parses BigInt literal', () => {
  const schema = canonize(BigIntLiteral);
  expect(schema.parse(42n)).toBe(42n);
});

it('correctly coerces number to BigInt literal', () => {
  const schema = canonize(BigIntLiteral);
  expect(schema.parse(42)).toBe(42n);
});

it('correctly coerces string to BigInt literal', () => {
  const schema = canonize(BigIntLiteral);
  expect(schema.parse('42')).toBe(42n);
});

it('throws on non-matching BigInt', () => {
  const schema = canonize(BigIntLiteral);
  expect(() => schema.parse(43n)).toThrow();
});

// Null literal
const NullLiteral = z.literal(null);

it('correctly parses null literal', () => {
  const schema = canonize(NullLiteral);
  expect(schema.parse(null)).toBe(null);
});

it('correctly coerces empty string to null literal', () => {
  const schema = canonize(NullLiteral);
  expect(schema.parse('')).toBe(null);
});

it('correctly coerces 0 to null literal', () => {
  const schema = canonize(NullLiteral);
  expect(schema.parse(0)).toBe(null);
});

it('correctly coerces false to null literal', () => {
  const schema = canonize(NullLiteral);
  expect(schema.parse(false)).toBe(null);
});

it('throws on truthy value for null literal', () => {
  const schema = canonize(NullLiteral);
  expect(() => schema.parse('hello')).toThrow();
});

// Special string literals
const EmptyStringLiteral = z.literal('');

it('correctly parses empty string literal', () => {
  const schema = canonize(EmptyStringLiteral);
  expect(schema.parse('')).toBe('');
});

it('correctly coerces null to empty string literal', () => {
  const schema = canonize(EmptyStringLiteral);
  expect(schema.parse(null)).toBe('');
});

it('throws on non-empty string for empty string literal', () => {
  const schema = canonize(EmptyStringLiteral);
  expect(() => schema.parse('hello')).toThrow();
});

// Negative number literals
const NegativeLiteral = z.literal(-42);

it('correctly parses negative number literal', () => {
  const schema = canonize(NegativeLiteral);
  expect(schema.parse(-42)).toBe(-42);
});

it('correctly coerces string to negative literal', () => {
  const schema = canonize(NegativeLiteral);
  expect(schema.parse('-42')).toBe(-42);
});

it('throws on positive when expecting negative literal', () => {
  const schema = canonize(NegativeLiteral);
  expect(() => schema.parse(42)).toThrow();
});
