import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// z.int() tests - safe integers
it('correctly parses a valid integer', () => {
  const schema = canonize(z.int());
  expect(schema.parse(42)).toBe(42);
});

it('correctly parses zero', () => {
  const schema = canonize(z.int());
  expect(schema.parse(0)).toBe(0);
});

it('correctly parses negative integer', () => {
  const schema = canonize(z.int());
  expect(schema.parse(-42)).toBe(-42);
});

it('correctly truncates positive float to integer', () => {
  const schema = canonize(z.int());
  expect(schema.parse(3.7)).toBe(3);
});

it('correctly truncates negative float to integer', () => {
  const schema = canonize(z.int());
  expect(schema.parse(-3.7)).toBe(-3);
});

it('correctly truncates float with many decimals', () => {
  const schema = canonize(z.int());
  expect(schema.parse(3.14159)).toBe(3);
});

it('correctly truncates float close to next integer', () => {
  const schema = canonize(z.int());
  expect(schema.parse(3.9)).toBe(3);
});

it('correctly truncates negative float close to next integer', () => {
  const schema = canonize(z.int());
  expect(schema.parse(-3.9)).toBe(-3);
});

it('correctly handles MAX_SAFE_INTEGER', () => {
  const schema = canonize(z.int());
  expect(schema.parse(Number.MAX_SAFE_INTEGER)).toBe(9007199254740991);
});

it('correctly handles MIN_SAFE_INTEGER', () => {
  const schema = canonize(z.int());
  expect(schema.parse(Number.MIN_SAFE_INTEGER)).toBe(-9007199254740991);
});

it('correctly truncates float at MAX_SAFE_INTEGER boundary', () => {
  const schema = canonize(z.int());
  expect(schema.parse(9007199254740991.9)).toBe(9007199254740991);
});

// From strings
it('correctly coerces integer string', () => {
  const schema = canonize(z.int());
  expect(schema.parse('42')).toBe(42);
});

it('correctly coerces negative integer string', () => {
  const schema = canonize(z.int());
  expect(schema.parse('-42')).toBe(-42);
});

it('correctly coerces and truncates float string', () => {
  const schema = canonize(z.int());
  expect(schema.parse('3.7')).toBe(3);
});

it('correctly coerces and truncates negative float string', () => {
  const schema = canonize(z.int());
  expect(schema.parse('-3.7')).toBe(-3);
});

it('correctly coerces float string with many decimals', () => {
  const schema = canonize(z.int());
  expect(schema.parse('3.14159')).toBe(3);
});

it('correctly coerces zero string', () => {
  const schema = canonize(z.int());
  expect(schema.parse('0')).toBe(0);
});

it('correctly coerces large integer string', () => {
  const schema = canonize(z.int());
  expect(schema.parse('1000000')).toBe(1000000);
});

// From booleans
it('correctly coerces true to 1', () => {
  const schema = canonize(z.int());
  expect(schema.parse(true)).toBe(1);
});

it('correctly coerces false to 0', () => {
  const schema = canonize(z.int());
  expect(schema.parse(false)).toBe(0);
});

// From null
it('correctly coerces null to 0', () => {
  const schema = canonize(z.int());
  expect(schema.parse(null)).toBe(0);
});

// From arrays
it('correctly coerces empty array to 0', () => {
  const schema = canonize(z.int());
  expect(schema.parse([])).toBe(0);
});

it('correctly coerces array with single integer', () => {
  const schema = canonize(z.int());
  expect(schema.parse([42])).toBe(42);
});

it('correctly coerces array with single float', () => {
  const schema = canonize(z.int());
  expect(schema.parse([3.7])).toBe(3);
});

it('correctly coerces array with single string', () => {
  const schema = canonize(z.int());
  expect(schema.parse(['42'])).toBe(42);
});

it('correctly coerces array with multiple elements to first', () => {
  const schema = canonize(z.int());
  expect(schema.parse([1, 2, 3])).toBe(1);
});

// From objects
it('correctly coerces object with valueOf returning integer', () => {
  const schema = canonize(z.int());
  const obj = {
    valueOf() {
      return 42;
    },
  };
  expect(schema.parse(obj)).toBe(42);
});

it('correctly coerces object with valueOf returning float', () => {
  const schema = canonize(z.int());
  const obj = {
    valueOf() {
      return 3.7;
    },
  };
  expect(schema.parse(obj)).toBe(3);
});

// z.int32() tests
it('correctly parses valid int32', () => {
  const schema = canonize(z.int32());
  expect(schema.parse(42)).toBe(42);
});

it('correctly parses zero for int32', () => {
  const schema = canonize(z.int32());
  expect(schema.parse(0)).toBe(0);
});

it('correctly parses negative int32', () => {
  const schema = canonize(z.int32());
  expect(schema.parse(-42)).toBe(-42);
});

it('correctly handles int32 max boundary', () => {
  const schema = canonize(z.int32());
  expect(schema.parse(2147483647)).toBe(2147483647);
});

it('correctly handles int32 min boundary', () => {
  const schema = canonize(z.int32());
  expect(schema.parse(-2147483648)).toBe(-2147483648);
});

it('correctly wraps int32 overflow positive', () => {
  const schema = canonize(z.int32());
  expect(schema.parse(2147483648)).toBe(-2147483648);
});

it('correctly wraps int32 overflow negative', () => {
  const schema = canonize(z.int32());
  expect(schema.parse(-2147483649)).toBe(2147483647);
});

it('correctly wraps large positive number to int32 range', () => {
  const schema = canonize(z.int32());
  expect(schema.parse(2147483650)).toBe(-2147483646);
});

it('correctly truncates and constrains float to int32', () => {
  const schema = canonize(z.int32());
  expect(schema.parse(3.7)).toBe(3);
});

it('correctly coerces string to int32', () => {
  const schema = canonize(z.int32());
  expect(schema.parse('42')).toBe(42);
});

it('correctly handles int32 boundary from string', () => {
  const schema = canonize(z.int32());
  expect(schema.parse('2147483647')).toBe(2147483647);
});

it('correctly wraps overflow int32 from string', () => {
  const schema = canonize(z.int32());
  expect(schema.parse('2147483648')).toBe(-2147483648);
});

it('correctly coerces boolean true to int32', () => {
  const schema = canonize(z.int32());
  expect(schema.parse(true)).toBe(1);
});

it('correctly coerces boolean false to int32', () => {
  const schema = canonize(z.int32());
  expect(schema.parse(false)).toBe(0);
});

it('correctly coerces null to int32 zero', () => {
  const schema = canonize(z.int32());
  expect(schema.parse(null)).toBe(0);
});

it('correctly coerces array to int32', () => {
  const schema = canonize(z.int32());
  expect(schema.parse([42])).toBe(42);
});

it('correctly handles int32 with empty array', () => {
  const schema = canonize(z.int32());
  expect(schema.parse([])).toBe(0);
});

// BigInt to int coercion
it('correctly coerces BigInt to int', () => {
  const schema = canonize(z.int());
  expect(schema.parse(42n)).toBe(42);
});

it('correctly coerces large BigInt to int', () => {
  const schema = canonize(z.int());
  expect(schema.parse(9007199254740991n)).toBe(9007199254740991);
});

it('correctly coerces zero BigInt to int', () => {
  const schema = canonize(z.int());
  expect(schema.parse(0n)).toBe(0);
});

it('correctly coerces negative BigInt to int', () => {
  const schema = canonize(z.int());
  expect(schema.parse(-42n)).toBe(-42);
});

it('correctly coerces BigInt to int32', () => {
  const schema = canonize(z.int32());
  expect(schema.parse(42n)).toBe(42);
});

it('correctly wraps large BigInt to int32 range', () => {
  const schema = canonize(z.int32());
  expect(schema.parse(2147483648n)).toBe(-2147483648);
});

// Beyond MAX_SAFE_INTEGER
it('correctly handles number beyond MAX_SAFE_INTEGER', () => {
  const schema = canonize(z.int());
  // Zod v4 requires safe integers, so values beyond MAX_SAFE_INTEGER are clamped
  expect(schema.parse(9007199254740992)).toBe(Number.MAX_SAFE_INTEGER);
});

it('correctly handles number beyond MAX_SAFE_INTEGER + 1', () => {
  const schema = canonize(z.int());
  // Zod v4 requires safe integers, so values beyond MAX_SAFE_INTEGER are clamped
  expect(schema.parse(9007199254740993)).toBe(Number.MAX_SAFE_INTEGER);
});

it('correctly truncates float beyond MAX_SAFE_INTEGER', () => {
  const schema = canonize(z.int());
  // Zod v4 requires safe integers, so values beyond MAX_SAFE_INTEGER are clamped
  expect(schema.parse(9007199254740992.5)).toBe(Number.MAX_SAFE_INTEGER);
});

// Scientific notation strings
it('correctly coerces scientific notation string to int', () => {
  const schema = canonize(z.int());
  expect(schema.parse('1e5')).toBe(100000);
});

it('correctly coerces negative scientific notation string to int', () => {
  const schema = canonize(z.int());
  expect(schema.parse('-1e3')).toBe(-1000);
});

it('correctly truncates scientific notation float to int', () => {
  const schema = canonize(z.int());
  expect(schema.parse('1.5e2')).toBe(150);
});

// Hex/octal/binary strings
it('correctly coerces hex string to int', () => {
  const schema = canonize(z.int());
  expect(schema.parse('0xFF')).toBe(255);
});

it('correctly coerces octal string to int', () => {
  const schema = canonize(z.int());
  expect(schema.parse('0o77')).toBe(63);
});

it('correctly coerces binary string to int', () => {
  const schema = canonize(z.int());
  expect(schema.parse('0b1010')).toBe(10);
});

it('correctly coerces hex string to int32', () => {
  const schema = canonize(z.int32());
  expect(schema.parse('0xFF')).toBe(255);
});

// Float.MAX_VALUE truncation
it('correctly truncates Float.MAX_VALUE', () => {
  const schema = canonize(z.int());
  // Zod v4 requires safe integers, so MAX_VALUE is clamped to MAX_SAFE_INTEGER
  expect(schema.parse(Number.MAX_VALUE)).toBe(Number.MAX_SAFE_INTEGER);
});

// Subnormal float truncation
it('correctly truncates subnormal float to 0', () => {
  const schema = canonize(z.int());
  expect(schema.parse(Number.MIN_VALUE)).toBe(0);
});

it('correctly truncates very small float to 0', () => {
  const schema = canonize(z.int());
  expect(schema.parse(0.1)).toBe(0);
});

// Negative zero for z.int()
it('correctly converts negative zero to positive zero for int', () => {
  const schema = canonize(z.int());
  const result = schema.parse(-0);
  expect(result).toBe(0);
  expect(Object.is(result, 0)).toBe(true);
});

it('correctly converts string "-0" to 0 for int', () => {
  const schema = canonize(z.int());
  expect(schema.parse('-0')).toBe(0);
});

// Zod wrappers - .optional()
it('correctly handles optional int with value', () => {
  const schema = canonize(z.int().optional());
  expect(schema.parse(42)).toBe(42);
});

it('correctly handles optional int with undefined', () => {
  const schema = canonize(z.int().optional());
  expect(schema.parse(undefined)).toBe(undefined);
});

it('correctly coerces and truncates float to optional int', () => {
  const schema = canonize(z.int().optional());
  expect(schema.parse(42.7)).toBe(42);
});

// Zod wrappers - .nullable()
it('correctly handles nullable int with value', () => {
  const schema = canonize(z.int().nullable());
  expect(schema.parse(42)).toBe(42);
});

it('correctly handles nullable int with null', () => {
  const schema = canonize(z.int().nullable());
  expect(schema.parse(null)).toBe(null);
});

it('correctly coerces string to nullable int', () => {
  const schema = canonize(z.int().nullable());
  expect(schema.parse('99')).toBe(99);
});

// Zod wrappers - .default()
it('correctly handles default int with value', () => {
  const schema = canonize(z.int().default(100));
  expect(schema.parse(42)).toBe(42);
});

it('correctly uses default when undefined', () => {
  const schema = canonize(z.int().default(100));
  expect(schema.parse(undefined)).toBe(100);
});

it('correctly coerces and truncates with default', () => {
  const schema = canonize(z.int().default(100));
  expect(schema.parse('42.9')).toBe(42);
});

// Zod wrappers - .catch()
it('correctly handles catch int with valid value', () => {
  const schema = canonize(z.int().catch(0));
  expect(schema.parse(42)).toBe(42);
});

it('correctly uses catch value on invalid input', () => {
  const schema = canonize(z.int().catch(0));
  expect(schema.parse('invalid')).toBe(0);
});

it('correctly truncates float with catch', () => {
  const schema = canonize(z.int().catch(0));
  expect(schema.parse(42.7)).toBe(42);
});
