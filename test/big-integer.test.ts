import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// From bigints - pass through
it('correctly parses a valid bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(42n)).toBe(42n);
});

it('correctly parses zero bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(0n)).toBe(0n);
});

it('correctly parses negative bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(-42n)).toBe(-42n);
});

it('correctly parses very large bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(9007199254740992n)).toBe(9007199254740992n);
});

it('correctly parses extremely large bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(999999999999999999999n)).toBe(999999999999999999999n);
});

// From numbers
it('correctly coerces integer to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(42)).toBe(42n);
});

it('correctly coerces negative integer to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(-42)).toBe(-42n);
});

it('correctly coerces zero to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(0)).toBe(0n);
});

it('correctly coerces and truncates positive float to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(3.7)).toBe(3n);
});

it('correctly coerces and truncates negative float to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(-3.7)).toBe(-3n);
});

it('correctly coerces and truncates float with many decimals', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(3.14159)).toBe(3n);
});

it('correctly handles MAX_SAFE_INTEGER', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(Number.MAX_SAFE_INTEGER)).toBe(9007199254740991n);
});

// From strings
it('correctly coerces integer string to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('42')).toBe(42n);
});

it('correctly coerces negative integer string to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('-42')).toBe(-42n);
});

it('correctly coerces zero string to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('0')).toBe(0n);
});

it('correctly coerces large integer string beyond MAX_SAFE_INTEGER', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('9007199254740992')).toBe(9007199254740992n);
});

it('correctly coerces very large integer string', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('999999999999999999999')).toBe(999999999999999999999n);
});

it('correctly coerces extremely large integer string', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('123456789012345678901234567890')).toBe(123456789012345678901234567890n);
});

it('correctly coerces hex string to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('0x1a')).toBe(26n);
});

it('correctly coerces uppercase hex string to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('0X1A')).toBe(26n);
});

it('correctly coerces octal string to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('0o17')).toBe(15n);
});

it('correctly coerces binary string to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('0b1010')).toBe(10n);
});

it('correctly coerces float string by truncating', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('3.7')).toBe(3n);
});

it('correctly coerces negative float string by truncating', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('-3.7')).toBe(-3n);
});

it('correctly handles empty string as 0n', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('')).toBe(0n);
});

it('correctly handles whitespace string as 0n', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('   ')).toBe(0n);
});

// From booleans
it('correctly coerces true to 1n', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(true)).toBe(1n);
});

it('correctly coerces false to 0n', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(false)).toBe(0n);
});

// From null
it('correctly coerces null to 0n', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(null)).toBe(0n);
});

// From arrays
it('correctly coerces empty array to 0n', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse([])).toBe(0n);
});

it('correctly coerces array with single number to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse([42])).toBe(42n);
});

it('correctly coerces array with single string to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(['42'])).toBe(42n);
});

it('correctly coerces array with single large string to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(['9007199254740992'])).toBe(9007199254740992n);
});

it('correctly coerces array with multiple elements to first', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse([1, 2, 3])).toBe(1n);
});

it('correctly coerces array with boolean to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse([true])).toBe(1n);
});

it('correctly coerces array with null to 0n', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse([null])).toBe(0n);
});

// From objects
it('correctly coerces object with valueOf returning number', () => {
  const schema = canonize(z.bigint());
  const obj = {
    valueOf() {
      return 42;
    },
  };
  expect(schema.parse(obj)).toBe(42n);
});

it('correctly coerces object with toString returning number string', () => {
  const schema = canonize(z.bigint());
  const obj = {
    toString() {
      return '42';
    },
  };
  expect(schema.parse(obj)).toBe(42n);
});

it('correctly coerces object with toString returning large number string', () => {
  const schema = canonize(z.bigint());
  const obj = {
    toString() {
      return '9007199254740992';
    },
  };
  expect(schema.parse(obj)).toBe(9007199254740992n);
});

// Edge cases
it('correctly handles bigint from very long string', () => {
  const schema = canonize(z.bigint());
  const longNumber = '1234567890'.repeat(10);
  expect(schema.parse(longNumber)).toBe(BigInt(longNumber));
});

it('correctly handles negative very large bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('-999999999999999999999')).toBe(-999999999999999999999n);
});

it('correctly handles hex string with large value', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('0xFFFFFFFFFFFFFFFF')).toBe(18446744073709551615n);
});

// NaN to bigint - should throw
it('throws when coercing NaN to bigint', () => {
  const schema = canonize(z.bigint());
  expect(() => schema.parse(NaN)).toThrow();
});

// Infinity to bigint - should throw
it('throws when coercing Infinity to bigint', () => {
  const schema = canonize(z.bigint());
  expect(() => schema.parse(Infinity)).toThrow();
});

it('throws when coercing -Infinity to bigint', () => {
  const schema = canonize(z.bigint());
  expect(() => schema.parse(-Infinity)).toThrow();
});

// Scientific notation in strings
it('correctly coerces scientific notation string to bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('1e20')).toBe(100000000000000000000n);
});

it('correctly coerces small scientific notation string', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('1e10')).toBe(10000000000n);
});

it('correctly handles negative scientific notation', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('-1e15')).toBe(-1000000000000000n);
});

// Float precision loss
it('correctly truncates float with precision loss', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(0.9999999999999999)).toBe(0n);
});

it('correctly truncates 1.9999999999999999 to 1n', () => {
  const schema = canonize(z.bigint());
  // Note: Due to JavaScript floating point precision, 1.9999999999999999 === 2
  // So this test actually expects 2n, not 1n
  expect(schema.parse(1.9999999999999999)).toBe(2n);
});

it('correctly handles float precision at large numbers', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(123456789.999)).toBe(123456789n);
});

// Negative zero
it('correctly converts negative zero to 0n', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse(-0)).toBe(0n);
});

it('correctly converts string "-0" to 0n', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('-0')).toBe(0n);
});

// Very large hex beyond MAX_SAFE_INTEGER
it('correctly handles very large hex value', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('0x10000000000000000')).toBe(18446744073709551616n);
});

it('correctly handles hex value way beyond MAX_SAFE_INTEGER', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse('0xFFFFFFFFFFFFFFFFFFFFFFFF')).toBe(BigInt('0xFFFFFFFFFFFFFFFFFFFFFFFF'));
});

// Array with bigints
it('correctly coerces array with bigint element', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse([42n])).toBe(42n);
});

it('correctly coerces array with large bigint', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse([9007199254740992n])).toBe(9007199254740992n);
});

it('correctly coerces array with multiple bigints to first', () => {
  const schema = canonize(z.bigint());
  expect(schema.parse([1n, 2n, 3n])).toBe(1n);
});

// Object with Symbol.toPrimitive returning bigint
it('correctly handles object with Symbol.toPrimitive returning bigint', () => {
  const schema = canonize(z.bigint());
  const obj = {
    [Symbol.toPrimitive]() {
      return 42n;
    },
  };
  expect(schema.parse(obj)).toBe(42n);
});

it('correctly handles Symbol.toPrimitive with large bigint', () => {
  const schema = canonize(z.bigint());
  const obj = {
    [Symbol.toPrimitive]() {
      return 9007199254740992n;
    },
  };
  expect(schema.parse(obj)).toBe(9007199254740992n);
});

// Error path coverage
it('throws when coercing undefined to bigint', () => {
  const schema = canonize(z.bigint());
  expect(() => schema.parse(undefined)).toThrow();
});

it('throws when string cannot be parsed as bigint', () => {
  const schema = canonize(z.bigint());
  expect(() => schema.parse('not a number')).toThrow();
});

it('throws when object has no valid conversion method', () => {
  const schema = canonize(z.bigint());
  const obj = { invalid: 'no valueOf or toString' };
  expect(() => schema.parse(obj)).toThrow();
});

it('throws when valueOf/toString return non-primitives', () => {
  const schema = canonize(z.bigint());
  const obj = {
    valueOf() {
      return { nested: 'object' };
    },
    toString() {
      return { another: 'object' };
    },
  };
  expect(() => schema.parse(obj)).toThrow();
});

it('handles JSON parsing fallback for invalid JSON strings', () => {
  const schema = canonize(z.bigint());
  // This will try BigInt() first (fail), then JSON.parse (fail), then throw
  expect(() => schema.parse('{ invalid json }')).toThrow();
});

// Symbols/functions handling
it('throws when coercing function to bigint', () => {
  const schema = canonize(z.bigint());
  expect(() => schema.parse(() => {})).toThrow();
});

it('throws when coercing symbol to bigint', () => {
  const schema = canonize(z.bigint());
  expect(() => schema.parse(Symbol('x'))).toThrow();
});
