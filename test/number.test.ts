import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// From numbers - pass through valid numbers
it('correctly parses a valid number', () => {
  const schema = canonize(z.number());
  expect(schema.parse(42)).toBe(42);
});

it('correctly parses a negative number', () => {
  const schema = canonize(z.number());
  expect(schema.parse(-42)).toBe(-42);
});

it('correctly parses zero', () => {
  const schema = canonize(z.number());
  expect(schema.parse(0)).toBe(0);
});

it('correctly parses negative zero', () => {
  const schema = canonize(z.number());
  expect(schema.parse(-0)).toBe(-0);
});

it('correctly parses a float', () => {
  const schema = canonize(z.number());
  expect(schema.parse(3.14)).toBe(3.14);
});

it('correctly parses a negative float', () => {
  const schema = canonize(z.number());
  expect(schema.parse(-3.14)).toBe(-3.14);
});

it('correctly parses very large numbers', () => {
  const schema = canonize(z.number());
  expect(schema.parse(1e10)).toBe(10000000000);
});

it('correctly parses very small numbers', () => {
  const schema = canonize(z.number());
  expect(schema.parse(1e-10)).toBe(1e-10);
});

it('correctly parses scientific notation', () => {
  const schema = canonize(z.number());
  expect(schema.parse(1.23e5)).toBe(123000);
});

it('correctly coerces NaN to a number', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse(NaN))).toBe(true);
});

it('correctly coerces Infinity', () => {
  const schema = canonize(z.custom((val) => typeof val === 'number'));
  expect(schema.parse(Infinity)).toBe(Infinity);
});

it('correctly coerces -Infinity', () => {
  const schema = canonize(z.custom((val) => typeof val === 'number'));
  expect(schema.parse(-Infinity)).toBe(-Infinity);
});

// From strings
it('correctly coerces a numeric string', () => {
  const schema = canonize(z.number());
  expect(schema.parse('42')).toBe(42);
});

it('correctly coerces a negative numeric string', () => {
  const schema = canonize(z.number());
  expect(schema.parse('-42')).toBe(-42);
});

it('correctly coerces a float string', () => {
  const schema = canonize(z.number());
  expect(schema.parse('3.14')).toBe(3.14);
});

it('correctly coerces a negative float string', () => {
  const schema = canonize(z.number());
  expect(schema.parse('-3.14')).toBe(-3.14);
});

it('correctly coerces zero string', () => {
  const schema = canonize(z.number());
  expect(schema.parse('0')).toBe(0);
});

it('correctly coerces scientific notation string', () => {
  const schema = canonize(z.number());
  expect(schema.parse('1e10')).toBe(10000000000);
});

it('correctly coerces negative scientific notation string', () => {
  const schema = canonize(z.number());
  expect(schema.parse('-1e5')).toBe(-100000);
});

it('correctly coerces small scientific notation string', () => {
  const schema = canonize(z.number());
  expect(schema.parse('1e-5')).toBe(0.00001);
});

it('correctly coerces "NaN" string to NaN', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse('NaN'))).toBe(true);
});

it('correctly coerces "Infinity" string to Infinity', () => {
  const schema = canonize(z.custom((val) => typeof val === 'number'));
  expect(schema.parse('Infinity')).toBe(Infinity);
});

it('correctly coerces "-Infinity" string to -Infinity', () => {
  const schema = canonize(z.custom((val) => typeof val === 'number'));
  expect(schema.parse('-Infinity')).toBe(-Infinity);
});

it('correctly coerces empty string to 0', () => {
  const schema = canonize(z.number());
  expect(schema.parse('')).toBe(0);
});

it('correctly coerces whitespace string to 0', () => {
  const schema = canonize(z.number());
  expect(schema.parse('   ')).toBe(0);
});

it('correctly coerces string with leading/trailing whitespace', () => {
  const schema = canonize(z.number());
  expect(schema.parse('  42  ')).toBe(42);
});

it('correctly coerces non-numeric string to NaN', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse('hello'))).toBe(true);
});

it('correctly coerces mixed alphanumeric string', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse('42px'))).toBe(true);
});

// From booleans
it('correctly coerces true to 1', () => {
  const schema = canonize(z.number());
  expect(schema.parse(true)).toBe(1);
});

it('correctly coerces false to 0', () => {
  const schema = canonize(z.number());
  expect(schema.parse(false)).toBe(0);
});

// From null
it('correctly coerces null to 0', () => {
  const schema = canonize(z.number());
  expect(schema.parse(null)).toBe(0);
});

// From arrays
it('correctly coerces empty array to 0', () => {
  const schema = canonize(z.number());
  expect(schema.parse([])).toBe(0);
});

it('correctly coerces array with single number', () => {
  const schema = canonize(z.number());
  expect(schema.parse([42])).toBe(42);
});

it('correctly coerces array with single string number', () => {
  const schema = canonize(z.number());
  expect(schema.parse(['42'])).toBe(42);
});

it('correctly coerces array with multiple numbers to first element', () => {
  const schema = canonize(z.number());
  expect(schema.parse([1, 2, 3])).toBe(1);
});

it('correctly coerces array with mixed types', () => {
  const schema = canonize(z.number());
  expect(schema.parse([42, 'hello', true])).toBe(42);
});

it('correctly coerces nested array', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse([[1, 2]]))).toBe(true);
});

it('correctly coerces array with null first element', () => {
  const schema = canonize(z.number());
  expect(schema.parse([null])).toBe(0);
});

it('correctly coerces array with boolean first element', () => {
  const schema = canonize(z.number());
  expect(schema.parse([true, false])).toBe(1);
});

// From objects
it('correctly coerces empty object to 0', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse({}))).toBe(true);
});

it('correctly coerces object with numeric property', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse({ value: 42 }))).toBe(true);
});

it('correctly coerces object with multiple properties', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse({ a: 1, b: 2 }))).toBe(true);
});

it('correctly coerces object with toString that returns a number', () => {
  const schema = canonize(z.number());
  const obj = {
    toString() {
      return '42';
    },
  };
  expect(schema.parse(obj)).toBe(42);
});

it('correctly coerces object with valueOf that returns a number', () => {
  const schema = canonize(z.number());
  const obj = {
    valueOf() {
      return 42;
    },
  };
  expect(schema.parse(obj)).toBe(42);
});

// BigInt coercion
it('correctly coerces BigInt to number', () => {
  const schema = canonize(z.number());
  expect(schema.parse(42n)).toBe(42);
});

it('correctly coerces large BigInt to number', () => {
  const schema = canonize(z.number());
  expect(schema.parse(9007199254740991n)).toBe(9007199254740991);
});

it('correctly coerces zero BigInt to number', () => {
  const schema = canonize(z.number());
  expect(schema.parse(0n)).toBe(0);
});

it('correctly coerces negative BigInt to number', () => {
  const schema = canonize(z.number());
  expect(schema.parse(-42n)).toBe(-42);
});

// Negative zero distinction
it('correctly preserves negative zero', () => {
  const schema = canonize(z.number());
  const result = schema.parse(-0);
  expect(Object.is(result, -0)).toBe(true);
  expect(Object.is(result, 0)).toBe(false);
});

it('correctly coerces string "-0" to negative zero', () => {
  const schema = canonize(z.number());
  const result = schema.parse('-0');
  expect(Object.is(result, -0)).toBe(true);
});

// Hex/octal/binary string coercion
it('correctly coerces hex string to number', () => {
  const schema = canonize(z.number());
  expect(schema.parse('0xFF')).toBe(255);
});

it('correctly coerces lowercase hex string to number', () => {
  const schema = canonize(z.number());
  expect(schema.parse('0xff')).toBe(255);
});

it('correctly coerces octal string to number', () => {
  const schema = canonize(z.number());
  expect(schema.parse('0o77')).toBe(63);
});

it('correctly coerces binary string to number', () => {
  const schema = canonize(z.number());
  expect(schema.parse('0b1010')).toBe(10);
});

it('correctly coerces uppercase binary string to number', () => {
  const schema = canonize(z.number());
  expect(schema.parse('0B1111')).toBe(15);
});

// Subnormal numbers
it('correctly handles subnormal numbers', () => {
  const schema = canonize(z.number());
  expect(schema.parse(Number.MIN_VALUE)).toBe(Number.MIN_VALUE);
});

it('correctly handles very small subnormal', () => {
  const schema = canonize(z.number());
  const subnormal = 5e-324; // smallest possible number
  expect(schema.parse(subnormal)).toBe(subnormal);
});

// Number.EPSILON edge cases
it('correctly handles Number.EPSILON', () => {
  const schema = canonize(z.number());
  expect(schema.parse(Number.EPSILON)).toBe(Number.EPSILON);
});

it('correctly handles 1 + Number.EPSILON', () => {
  const schema = canonize(z.number());
  expect(schema.parse(1 + Number.EPSILON)).toBe(1 + Number.EPSILON);
});

// String edge cases
it('correctly handles string with multiple decimal points', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse('1.2.3'))).toBe(true);
});

it('correctly handles string with valid number and invalid suffix', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse('42px'))).toBe(true);
});

it('correctly handles string with invalid prefix', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse('px42'))).toBe(true);
});

// Objects with both valueOf and toString
it('correctly prioritizes valueOf over toString', () => {
  const schema = canonize(z.number());
  const obj = {
    valueOf() {
      return 42;
    },
    toString() {
      return '100';
    },
  };
  expect(schema.parse(obj)).toBe(42);
});

it('correctly falls back to toString when valueOf returns object', () => {
  const schema = canonize(z.nan());
  const obj = {
    valueOf() {
      return {};
    },
    toString() {
      return 'hello'; // Non-numeric, should result in NaN
    },
  };
  expect(Number.isNaN(schema.parse(obj))).toBe(true);
});

// Arrays with special values
it('correctly handles array with NaN', () => {
  const schema = canonize(z.nan());
  expect(Number.isNaN(schema.parse([NaN]))).toBe(true);
});

it('correctly handles array with Infinity', () => {
  const schema = canonize(z.custom((val) => typeof val === 'number'));
  expect(schema.parse([Infinity])).toBe(Infinity);
});

it('correctly handles array with -Infinity', () => {
  const schema = canonize(z.custom((val) => typeof val === 'number'));
  expect(schema.parse([-Infinity])).toBe(-Infinity);
});

// Zod wrappers - .optional()
it('correctly handles optional number with value', () => {
  const schema = canonize(z.number().optional());
  expect(schema.parse(42)).toBe(42);
});

it('correctly handles optional number with undefined', () => {
  const schema = canonize(z.number().optional());
  expect(schema.parse(undefined)).toBe(undefined);
});

it('correctly coerces string to optional number', () => {
  const schema = canonize(z.number().optional());
  expect(schema.parse('42')).toBe(42);
});

// Zod wrappers - .nullable()
it('correctly handles nullable number with value', () => {
  const schema = canonize(z.number().nullable());
  expect(schema.parse(42)).toBe(42);
});

it('correctly handles nullable number with null', () => {
  const schema = canonize(z.number().nullable());
  expect(schema.parse(null)).toBe(null);
});

it('correctly coerces string to nullable number', () => {
  const schema = canonize(z.number().nullable());
  expect(schema.parse('99')).toBe(99);
});

it('coerces empty string to null for nullable number', () => {
  const schema = canonize(z.number().nullable());
  expect(schema.parse('')).toBe(null);
});

// Zod wrappers - .default()
it('correctly handles default number with value', () => {
  const schema = canonize(z.number().default(100));
  expect(schema.parse(42)).toBe(42);
});

it('correctly uses default when undefined', () => {
  const schema = canonize(z.number().default(100));
  expect(schema.parse(undefined)).toBe(100);
});

it('correctly coerces string with default', () => {
  const schema = canonize(z.number().default(100));
  expect(schema.parse('42')).toBe(42);
});

// Zod wrappers - .catch()
it('correctly handles catch number with valid value', () => {
  const schema = canonize(z.number().catch(0));
  expect(schema.parse(42)).toBe(42);
});

it('correctly uses catch value on invalid input', () => {
  const schema = canonize(z.number().catch(0));
  expect(schema.parse('invalid')).toBe(0);
});

it('correctly coerces valid string with catch', () => {
  const schema = canonize(z.number().catch(0));
  expect(schema.parse('42')).toBe(42);
});

// Symbols/functions handling
it('coerces function to NaN for number', () => {
  const schema = canonize(z.nan());
  const fn = function () {
    return 1;
  };
  expect(Number.isNaN(schema.parse(fn))).toBe(true);
});

it('coerces symbol to NaN for number', () => {
  const schema = canonize(z.nan());
  const sym = Symbol('x');
  expect(Number.isNaN(schema.parse(sym))).toBe(true);
});
