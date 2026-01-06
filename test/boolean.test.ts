import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// From booleans - pass through
it('correctly parses true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(true)).toBe(true);
});

it('correctly parses false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(false)).toBe(false);
});

// From numbers
it('correctly coerces 0 to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(0)).toBe(false);
});

it('correctly coerces -0 to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(-0)).toBe(false);
});

it('correctly coerces 1 to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(1)).toBe(true);
});

it('correctly coerces -1 to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(-1)).toBe(true);
});

it('correctly coerces positive number to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(42)).toBe(true);
});

it('correctly coerces negative number to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(-42)).toBe(true);
});

it('correctly coerces NaN to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(NaN)).toBe(false);
});

it('correctly coerces Infinity to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(Infinity)).toBe(true);
});

it('correctly coerces -Infinity to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(-Infinity)).toBe(true);
});

// From strings - truthy values (case insensitive)
it('correctly coerces "true" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('true')).toBe(true);
});

it('correctly coerces "TRUE" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('TRUE')).toBe(true);
});

it('correctly coerces "True" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('True')).toBe(true);
});

it('correctly coerces "TrUe" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('TrUe')).toBe(true);
});

it('correctly coerces "1" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('1')).toBe(true);
});

it('correctly coerces "yes" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('yes')).toBe(true);
});

it('correctly coerces "YES" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('YES')).toBe(true);
});

it('correctly coerces "Yes" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('Yes')).toBe(true);
});

it('correctly coerces "on" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('on')).toBe(true);
});

it('correctly coerces "ON" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('ON')).toBe(true);
});

it('correctly coerces "On" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('On')).toBe(true);
});

it('correctly coerces "y" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('y')).toBe(true);
});

it('correctly coerces "Y" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('Y')).toBe(true);
});

it('correctly coerces "enabled" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('enabled')).toBe(true);
});

it('correctly coerces "ENABLED" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('ENABLED')).toBe(true);
});

it('correctly coerces "Enabled" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('Enabled')).toBe(true);
});

// From strings - falsy values (case insensitive)
it('correctly coerces "false" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('false')).toBe(false);
});

it('correctly coerces "FALSE" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('FALSE')).toBe(false);
});

it('correctly coerces "False" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('False')).toBe(false);
});

it('correctly coerces "0" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('0')).toBe(false);
});

it('correctly coerces "no" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('no')).toBe(false);
});

it('correctly coerces "NO" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('NO')).toBe(false);
});

it('correctly coerces "No" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('No')).toBe(false);
});

it('correctly coerces "off" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('off')).toBe(false);
});

it('correctly coerces "OFF" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('OFF')).toBe(false);
});

it('correctly coerces "Off" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('Off')).toBe(false);
});

it('correctly coerces "n" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('n')).toBe(false);
});

it('correctly coerces "N" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('N')).toBe(false);
});

it('correctly coerces "disabled" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('disabled')).toBe(false);
});

it('correctly coerces "DISABLED" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('DISABLED')).toBe(false);
});

it('correctly coerces "Disabled" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('Disabled')).toBe(false);
});

// String edge cases - whitespace handling
it('correctly handles whitespace around "true"', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(' true ')).toBe(true);
});

it('correctly handles newline around "yes"', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('\nyes\n')).toBe(true);
});

it('correctly handles tab around "true"', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('\ttrue\t')).toBe(true);
});

it('correctly handles whitespace around "false"', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(' false ')).toBe(false);
});

it('correctly handles mixed whitespace around "enabled"', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('  \n\tenabled\t\n  ')).toBe(true);
});

// String edge cases - empty and non-matching
it('correctly coerces empty string to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('')).toBe(false);
});

it('throws on non-matching string "maybe"', () => {
  const schema = canonize(z.boolean());
  expect(() => schema.parse('maybe')).toThrow();
});

it('throws on non-matching string "unknown"', () => {
  const schema = canonize(z.boolean());
  expect(() => schema.parse('unknown')).toThrow();
});

it('throws on non-matching string "2"', () => {
  const schema = canonize(z.boolean());
  expect(() => schema.parse('2')).toThrow();
});

it('throws on random string', () => {
  const schema = canonize(z.boolean());
  expect(() => schema.parse('hello world')).toThrow();
});

// From null
it('correctly coerces null to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(null)).toBe(false);
});

// From arrays
it('correctly coerces empty array to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse([])).toBe(false);
});

it('correctly coerces non-empty array to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse([1, 2, 3])).toBe(true);
});

it('correctly coerces array with single "true" string', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(['true'])).toBe(true);
});

it('correctly coerces array with single 1', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse([1])).toBe(true);
});

it('correctly coerces array with single 0', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse([0])).toBe(false);
});

it('correctly coerces array with "false" string', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(['false'])).toBe(false);
});

it('correctly coerces array with true boolean', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse([true])).toBe(true);
});

it('correctly coerces array with false boolean', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse([false])).toBe(false);
});

// From objects
it('correctly coerces empty object to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse({})).toBe(false);
});

it('correctly coerces non-empty object to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse({ key: 'value' })).toBe(true);
});

it('correctly coerces object with any property to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse({ a: 1 })).toBe(true);
});

it('correctly coerces object with multiple properties to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse({ a: 1, b: 2 })).toBe(true);
});

it('correctly coerces object with false value to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse({ value: false })).toBe(true);
});

// BigInt to boolean
it('correctly coerces BigInt 0n to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(0n)).toBe(false);
});

it('correctly coerces BigInt 1n to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(1n)).toBe(true);
});

it('correctly coerces large BigInt to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(42n)).toBe(true);
});

it('correctly coerces negative BigInt to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(-1n)).toBe(true);
});

it('correctly coerces very large BigInt to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(9007199254740992n)).toBe(true);
});

// Number.EPSILON to boolean
it('correctly coerces Number.EPSILON to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(Number.EPSILON)).toBe(true);
});

// Subnormal numbers
it('correctly coerces subnormal number to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(Number.MIN_VALUE)).toBe(true);
});

it('correctly coerces very small subnormal to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(5e-324)).toBe(true);
});

// Number.MAX_VALUE
it('correctly coerces Number.MAX_VALUE to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse(Number.MAX_VALUE)).toBe(true);
});

// String abbreviations
it('correctly coerces "t" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('t')).toBe(true);
});

it('correctly coerces "T" to true', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('T')).toBe(true);
});

it('correctly coerces "f" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('f')).toBe(false);
});

it('correctly coerces "F" to false', () => {
  const schema = canonize(z.boolean());
  expect(schema.parse('F')).toBe(false);
});

// Objects with boolean-indicating properties
it('correctly coerces object with boolean valueOf', () => {
  const schema = canonize(z.boolean());
  const obj = {
    valueOf() {
      return true;
    },
  };
  expect(schema.parse(obj)).toBe(true);
});

it('correctly coerces object with false valueOf', () => {
  const schema = canonize(z.boolean());
  const obj = {
    valueOf() {
      return false;
    },
  };
  expect(schema.parse(obj)).toBe(false);
});

// Zod wrappers - .optional()
it('correctly handles optional boolean with value', () => {
  const schema = canonize(z.boolean().optional());
  expect(schema.parse(true)).toBe(true);
});

it('correctly handles optional boolean with undefined', () => {
  const schema = canonize(z.boolean().optional());
  expect(schema.parse(undefined)).toBe(undefined);
});

it('correctly coerces string to optional boolean', () => {
  const schema = canonize(z.boolean().optional());
  expect(schema.parse('true')).toBe(true);
});

// Zod wrappers - .nullable()
it('correctly handles nullable boolean with value', () => {
  const schema = canonize(z.boolean().nullable());
  expect(schema.parse(false)).toBe(false);
});

it('correctly handles nullable boolean with null', () => {
  const schema = canonize(z.boolean().nullable());
  expect(schema.parse(null)).toBe(null);
});

it('correctly coerces number to nullable boolean', () => {
  const schema = canonize(z.boolean().nullable());
  expect(schema.parse(1)).toBe(true);
});

// Zod wrappers - .default()
it('correctly handles default boolean with value', () => {
  const schema = canonize(z.boolean().default(false));
  expect(schema.parse(true)).toBe(true);
});

it('correctly uses default when undefined', () => {
  const schema = canonize(z.boolean().default(false));
  expect(schema.parse(undefined)).toBe(false);
});

it('correctly coerces with default', () => {
  const schema = canonize(z.boolean().default(false));
  expect(schema.parse('yes')).toBe(true);
});

// Zod wrappers - .catch()
it('correctly handles catch boolean with valid value', () => {
  const schema = canonize(z.boolean().catch(false));
  expect(schema.parse(true)).toBe(true);
});

it('correctly coerces string with catch', () => {
  const schema = canonize(z.boolean().catch(false));
  expect(schema.parse('no')).toBe(false);
});

// Error path and edge case coverage
it('handles object with valueOf returning non-primitive', () => {
  const schema = canonize(z.boolean());
  const obj = {
    valueOf() {
      return { nested: 'object' };
    },
  };
  // extractPrimitiveValue returns object, then Object.keys checks if empty
  expect(schema.parse(obj)).toBe(true); // non-empty object → true
});

it('handles object with many keys for edge case', () => {
  const schema = canonize(z.boolean());
  const obj = { a: 1, b: 2, c: 3, d: 4, e: 5 };
  expect(schema.parse(obj)).toBe(true); // keys.length > 0
});

// Symbols/functions handling
it('coerces function to true for boolean', () => {
  const schema = canonize(z.boolean());
  const fn = () => 1;
  expect(schema.parse(fn)).toBe(true);
});

it('coerces symbol to true for boolean', () => {
  const schema = canonize(z.boolean());
  const sym = Symbol('x');
  expect(schema.parse(sym)).toBe(true);
});
