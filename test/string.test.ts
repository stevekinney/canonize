import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

it('correctly parses a string schema', () => {
  const schema = canonize(z.string());
  expect(schema.parse('hello')).toBe('hello');
});

it('correctly coerces a number to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(42)).toBe('42');
});

it('correcly coerces a boolean to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(true)).toBe('true');
});

it('correctly coerces a date to a string', () => {
  const schema = canonize(z.string());
  const date = new Date('2024-01-01T00:00:00Z');
  // Date coercion uses toJSON (toISOString) for consistent string representation
  expect(schema.parse(date)).toBe(date.toISOString());
});

it('correctly coerces null to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(null)).toBe('');
});

it('correctly coerces undefined to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(undefined)).toBe('');
});

it('correctly coerces an array to a string', () => {
  const schema = canonize(z.string());
  const words = ['hello', 'world'];
  expect(schema.parse(words)).toBe('hello, world');
});

it('correctly coerces an object to a string', () => {
  const schema = canonize(z.string());
  const obj = { key: 'value' };
  expect(schema.parse(obj)).toBe('key: value');
});

it('correctly coerces an object with multiple entries to a string', () => {
  const schema = canonize(z.string());
  const obj = { name: 'Alice', age: 30 };
  expect(schema.parse(obj)).toBe('name: Alice, age: 30');
});

it('correctly coerces an empty object to a string', () => {
  const schema = canonize(z.string());
  const obj = {};
  expect(schema.parse(obj)).toBe('');
});

// Number edge cases
it('correctly coerces negative numbers to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(-42)).toBe('-42');
});

it('correctly coerces zero to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(0)).toBe('0');
});

it('correctly coerces decimal numbers to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(3.14)).toBe('3.14');
});

it('correctly coerces very large numbers to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(1e10)).toBe('10000000000');
});

it('correctly coerces very small numbers to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(1e-10)).toBe('1e-10');
});

it('correctly coerces NaN to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(NaN)).toBe('NaN');
});

it('correctly coerces Infinity to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(Infinity)).toBe('Infinity');
});

it('correctly coerces -Infinity to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(-Infinity)).toBe('-Infinity');
});

// String edge cases
it('passes through an already valid string unchanged', () => {
  const schema = canonize(z.string());
  expect(schema.parse('already a string')).toBe('already a string');
});

it('passes through an empty string unchanged', () => {
  const schema = canonize(z.string());
  expect(schema.parse('')).toBe('');
});

it('correctly handles strings with special characters', () => {
  const schema = canonize(z.string());
  expect(schema.parse('hello\nworld')).toBe('hello\nworld');
  expect(schema.parse('hello\tworld')).toBe('hello\tworld');
  expect(schema.parse('hello"world')).toBe('hello"world');
  expect(schema.parse("hello'world")).toBe("hello'world");
});

it('correctly handles strings with unicode and emojis', () => {
  const schema = canonize(z.string());
  expect(schema.parse('Hello 👋 World 🌍')).toBe('Hello 👋 World 🌍');
  expect(schema.parse('café')).toBe('café');
});

// Boolean edge cases
it('correctly coerces false to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(false)).toBe('false');
});

// Array edge cases
it('correctly coerces an empty array to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse([])).toBe('');
});

it('correctly coerces an array with a single element', () => {
  const schema = canonize(z.string());
  expect(schema.parse(['single'])).toBe('single');
});

it('correctly coerces nested arrays to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse([1, [2, 3]])).toBe('1, [2, 3]');
});

it('correctly coerces arrays with mixed types to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse([1, 'hello', true, null])).toBe('1, hello, true, ');
});

it('correctly coerces arrays with null to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse([null, null])).toBe(', ');
});

it('correctly coerces arrays with undefined to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse([undefined, undefined])).toBe(', ');
});

it('correctly coerces arrays with empty strings to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(['', 'hello', ''])).toBe(', hello, ');
});

it('correctly coerces arrays with nested objects to a string', () => {
  const schema = canonize(z.string());
  expect(schema.parse([{ a: 1 }, { b: 2 }])).toBe('[object Object], [object Object]');
});

it('correctly coerces arrays with mixed values including objects', () => {
  const schema = canonize(z.string());
  expect(schema.parse([1, { key: 'value' }, 'text'])).toBe('1, [object Object], text');
});

// Object edge cases
it('correctly coerces objects with nested objects to a string', () => {
  const schema = canonize(z.string());
  const obj = { user: { name: 'Alice', age: 30 } };
  expect(schema.parse(obj)).toBe('user: [object Object]');
});

it('correctly coerces objects with nested arrays to a string', () => {
  const schema = canonize(z.string());
  const obj = { items: [1, 2, 3] };
  expect(schema.parse(obj)).toBe('items: 1,2,3');
});

it('correctly coerces objects with null values to a string', () => {
  const schema = canonize(z.string());
  const obj = { key: null };
  expect(schema.parse(obj)).toBe('');
});

it('correctly coerces objects with undefined values to a string', () => {
  const schema = canonize(z.string());
  const obj = { key: undefined };
  expect(schema.parse(obj)).toBe('');
});

it('correctly coerces objects with empty string values to a string', () => {
  const schema = canonize(z.string());
  const obj = { key: '' };
  expect(schema.parse(obj)).toBe('');
});

it('correctly coerces objects with boolean values to a string', () => {
  const schema = canonize(z.string());
  const obj = { active: true, deleted: false };
  expect(schema.parse(obj)).toBe('active: true, deleted: false');
});

it('correctly coerces objects with mixed value types to a string', () => {
  const schema = canonize(z.string());
  const obj = { name: 'Alice', age: 30, active: true, data: null };
  expect(schema.parse(obj)).toBe('name: Alice, age: 30, active: true');
});

it('correctkly coerces objects with 0 as a value to a string', () => {
  const schema = canonize(z.string());
  const obj = { count: 0 };
  expect(schema.parse(obj)).toBe('count: 0');
});

it('correctly coerces objects with false as a value to a string', () => {
  const schema = canonize(z.string());
  const obj = { isActive: false };
  expect(schema.parse(obj)).toBe('isActive: false');
});

it('correctly coerces objects with numeric keys to a string', () => {
  const schema = canonize(z.string());
  const obj = { 0: 'zero', 1: 'one', 2: 'two' };
  expect(schema.parse(obj)).toBe('0: zero, 1: one, 2: two');
});

it('correctly coerces objects with special character keys to a string', () => {
  const schema = canonize(z.string());
  const obj = { 'key-with-dash': 'value', 'key.with.dot': 'value2' };
  expect(schema.parse(obj)).toBe('key-with-dash: value, key.with.dot: value2');
});

// toString() method handling
it('correctly handles object with custom toString method', () => {
  const schema = canonize(z.string());
  const obj = {
    toString() {
      return 'custom string';
    },
  };
  expect(schema.parse(obj)).toBe('custom string');
});

it('correctly handles object with toString returning empty string', () => {
  const schema = canonize(z.string());
  const obj = {
    toString() {
      return '';
    },
  };
  expect(schema.parse(obj)).toBe('');
});

it('correctly handles object with toString returning number string', () => {
  const schema = canonize(z.string());
  const obj = {
    toString() {
      return '42';
    },
  };
  expect(schema.parse(obj)).toBe('42');
});

it('correctly handles array with custom toString', () => {
  const schema = canonize(z.string());
  const arr = [1, 2, 3];
  arr.toString = function () {
    return 'custom array string';
  };
  expect(schema.parse(arr)).toBe('custom array string');
});

// Symbol.toPrimitive handling
it('correctly handles object with Symbol.toPrimitive returning string', () => {
  const schema = canonize(z.string());
  const obj = {
    [Symbol.toPrimitive](hint: string) {
      return hint === 'string' ? 'primitive string' : 'primitive string';
    },
  };
  expect(schema.parse(obj)).toBe('primitive string');
});

it('correctly handles object with Symbol.toPrimitive returning number', () => {
  const schema = canonize(z.string());
  const obj = {
    [Symbol.toPrimitive](hint: string) {
      return hint === 'number' ? 42 : '42';
    },
  };
  expect(schema.parse(obj)).toBe('42');
});

it('correctly handles Symbol.toPrimitive with different hints', () => {
  const schema = canonize(z.string());
  const obj = {
    [Symbol.toPrimitive](hint: string) {
      if (hint === 'string') return 'string hint';
      if (hint === 'number') return 99;
      return 'default hint';
    },
  };
  expect(schema.parse(obj)).toBe('string hint');
});

it('correctly prioritizes Symbol.toPrimitive over toString', () => {
  const schema = canonize(z.string());
  const obj = {
    [Symbol.toPrimitive]() {
      return 'from toPrimitive';
    },
    toString() {
      return 'from toString';
    },
  };
  expect(schema.parse(obj)).toBe('from toPrimitive');
});

// valueOf() handling
it('correctly handles object with valueOf returning primitive', () => {
  const schema = canonize(z.string());
  const obj = {
    valueOf() {
      return 'value';
    },
  };
  expect(schema.parse(obj)).toBe('value');
});

it('correctly handles number object with valueOf', () => {
  const schema = canonize(z.string());
  const obj = {
    valueOf() {
      return 42;
    },
  };
  expect(schema.parse(obj)).toBe('42');
});

// toJSON() method handling
it('correctly handles object with toJSON method', () => {
  const schema = canonize(z.string());
  const obj = {
    value: 'ignored',
    toJSON() {
      return 'from toJSON';
    },
  };
  expect(schema.parse(obj)).toBe('from toJSON');
});

it('correctly handles Date with toJSON method', () => {
  const schema = canonize(z.string());
  const date = new Date('2024-01-15T10:30:00.000Z');
  expect(schema.parse(date)).toBe(date.toISOString());
});

it('correctly handles object with toJSON returning number', () => {
  const schema = canonize(z.string());
  const obj = {
    toJSON() {
      return 42;
    },
  };
  expect(schema.parse(obj)).toBe('42');
});

it('correctly handles object with toJSON returning object', () => {
  const schema = canonize(z.string());
  const obj = {
    toJSON() {
      return { key: 'value' };
    },
  };
  expect(schema.parse(obj)).toBe('key: value');
});

it('correctly handles nested toJSON calls', () => {
  const schema = canonize(z.string());
  const inner = {
    toJSON() {
      return 'inner';
    },
  };
  const outer = {
    toJSON() {
      return inner;
    },
  };
  expect(schema.parse(outer)).toBe('inner');
});

// BigInt coercion
it('correctly coerces BigInt to string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(42n)).toBe('42');
});

it('correctly coerces large BigInt to string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(9007199254740992n)).toBe('9007199254740992');
});

it('correctly coerces negative BigInt to string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(-123n)).toBe('-123');
});

it('correctly coerces BigInt zero to string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(0n)).toBe('0');
});

// Negative zero
it('correctly coerces negative zero to string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(-0)).toBe('0'); // JavaScript converts -0 to '0'
});

// Symbol handling
it('correctly coerces Symbol to string', () => {
  const schema = canonize(z.string());
  const sym = Symbol('test');
  expect(schema.parse(sym)).toBe('Symbol(test)');
});

it('correctly coerces Symbol without description', () => {
  const schema = canonize(z.string());
  const sym = Symbol();
  expect(schema.parse(sym)).toBe('Symbol()');
});

// Function coercion
it('correctly coerces function to string', () => {
  const schema = canonize(z.string());
  function myFunc() {
    return 42;
  }
  expect(schema.parse(myFunc)).toContain('function myFunc');
});

it('correctly coerces arrow function to string', () => {
  const schema = canonize(z.string());
  const arrowFunc = () => 'hello';
  expect(schema.parse(arrowFunc)).toContain('=>');
});

// RegExp coercion
it('correctly coerces RegExp to string', () => {
  const schema = canonize(z.string());
  expect(schema.parse(/test/gi)).toBe('/test/gi');
});

it('correctly coerces RegExp with special characters', () => {
  const schema = canonize(z.string());
  expect(schema.parse(/\d+\.\w+/)).toBe('/\\d+\\.\\w+/');
});

// Error objects
it('correctly coerces Error to string', () => {
  const schema = canonize(z.string());
  const err = new Error('test error');
  expect(schema.parse(err)).toContain('Error: test error');
});

it('correctly coerces TypeError to string', () => {
  const schema = canonize(z.string());
  const err = new TypeError('type error');
  expect(schema.parse(err)).toContain('TypeError: type error');
});

// Set and Map
it('correctly coerces Set to string', () => {
  const schema = canonize(z.string());
  const set = new Set([1, 2, 3]);
  expect(schema.parse(set)).toBe('1, 2, 3');
});

it('correctly coerces empty Set to string', () => {
  const schema = canonize(z.string());
  const set = new Set();
  expect(schema.parse(set)).toBe('');
});

it('correctly coerces Map to string', () => {
  const schema = canonize(z.string());
  const map = new Map([
    ['a', 1],
    ['b', 2],
  ]);
  expect(schema.parse(map)).toBe('a: 1, b: 2');
});

it('correctly coerces empty Map to string', () => {
  const schema = canonize(z.string());
  const map = new Map();
  expect(schema.parse(map)).toBe('');
});

// TypedArrays
it('correctly coerces Uint8Array to string', () => {
  const schema = canonize(z.string());
  const arr = new Uint8Array([1, 2, 3]);
  expect(schema.parse(arr)).toBe('1, 2, 3');
});

it('correctly coerces Int32Array to string', () => {
  const schema = canonize(z.string());
  const arr = new Int32Array([42, -42, 0]);
  expect(schema.parse(arr)).toBe('42, -42, 0');
});

// Whitespace strings
it('correctly preserves leading/trailing whitespace', () => {
  const schema = canonize(z.string());
  expect(schema.parse('  hello  ')).toBe('  hello  ');
});

it('correctly preserves multiple spaces', () => {
  const schema = canonize(z.string());
  expect(schema.parse('hello     world')).toBe('hello     world');
});

// Objects with circular references
it('handles circular references gracefully', () => {
  const schema = canonize(z.string());
  const obj: any = { a: 1 };
  obj.self = obj;
  expect(() => schema.parse(obj)).toThrow();
});

// WeakMap and WeakSet
it('correctly coerces WeakMap to string', () => {
  const schema = canonize(z.string());
  const wm = new WeakMap();
  expect(schema.parse(wm)).toBe('[object WeakMap]');
});

it('correctly coerces WeakSet to string', () => {
  const schema = canonize(z.string());
  const ws = new WeakSet();
  expect(schema.parse(ws)).toBe('[object WeakSet]');
});

// Zod wrappers - .optional()
it('correctly handles optional string with value', () => {
  const schema = canonize(z.string().optional());
  expect(schema.parse('hello')).toBe('hello');
});

it('correctly handles optional string with undefined', () => {
  const schema = canonize(z.string().optional());
  expect(schema.parse(undefined)).toBe(undefined);
});

it('correctly coerces number to optional string', () => {
  const schema = canonize(z.string().optional());
  expect(schema.parse(42)).toBe('42');
});

// Zod wrappers - .nullable()
it('correctly handles nullable string with value', () => {
  const schema = canonize(z.string().nullable());
  expect(schema.parse('hello')).toBe('hello');
});

it('correctly handles nullable string with null', () => {
  const schema = canonize(z.string().nullable());
  expect(schema.parse(null)).toBe(null);
});

it('correctly coerces number to nullable string', () => {
  const schema = canonize(z.string().nullable());
  expect(schema.parse(99)).toBe('99');
});

it('coerces empty string to null for nullable string', () => {
  const schema = canonize(z.string().nullable());
  expect(schema.parse('')).toBe(null);
});

// Zod wrappers - .default()
it('correctly handles default string with value', () => {
  const schema = canonize(z.string().default('default'));
  expect(schema.parse('hello')).toBe('hello');
});

it('correctly uses default when undefined', () => {
  const schema = canonize(z.string().default('default'));
  expect(schema.parse(undefined)).toBe('default');
});

it('correctly coerces with default', () => {
  const schema = canonize(z.string().default('default'));
  expect(schema.parse(42)).toBe('42');
});

// Zod wrappers - .catch()
it('correctly handles catch string with valid value', () => {
  const schema = canonize(z.string().catch('fallback'));
  expect(schema.parse('hello')).toBe('hello');
});

it('correctly coerces number with catch', () => {
  const schema = canonize(z.string().catch('fallback'));
  expect(schema.parse(42)).toBe('42');
});

it('falls back to native String() for non-plain objects', () => {
  const schema = canonize(z.string());
  class Custom {}
  const reference = new Custom();
  expect(schema.parse(reference)).toBe(String(reference));
});
