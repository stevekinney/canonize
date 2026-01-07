import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

const PersonSchema = z.object({
  name: z.string(),
  age: z.number(),
});

// From objects - pass through with property coercion
it('accepts raw object shapes', () => {
  const schema = canonize({ name: z.string(), age: z.number() });
  expect(schema.parse({ name: 'Alice', age: '30' })).toEqual({
    name: 'Alice',
    age: 30,
  });
});

it('correctly parses a valid object', () => {
  const schema = canonize(PersonSchema);
  expect(schema.parse({ name: 'Alice', age: 30 })).toEqual({
    name: 'Alice',
    age: 30,
  });
});

it('correctly coerces properties to correct types', () => {
  const schema = canonize(PersonSchema);
  expect(schema.parse({ name: 'Alice', age: '30' })).toEqual({
    name: 'Alice',
    age: 30,
  });
});

it('correctly coerces all properties', () => {
  const schema = canonize(PersonSchema);
  expect(schema.parse({ name: 123, age: '42' })).toEqual({
    name: '123',
    age: 42,
  });
});

// Extra properties
it('strips extra properties by default', () => {
  const schema = canonize(PersonSchema);
  expect(schema.parse({ name: 'Alice', age: 30, extra: 'value' })).toEqual({
    name: 'Alice',
    age: 30,
  });
});

it('strips multiple extra properties', () => {
  const schema = canonize(PersonSchema);
  expect(schema.parse({ name: 'Alice', age: 30, extra1: 'a', extra2: 'b' })).toEqual({
    name: 'Alice',
    age: 30,
  });
});

// Missing required properties
it('throws on missing required property', () => {
  const schema = canonize(PersonSchema);
  expect(() => schema.parse({ name: 'Alice' })).toThrow();
});

it('throws on missing all properties', () => {
  const schema = canonize(PersonSchema);
  expect(() => schema.parse({})).toThrow();
});

// Optional properties
const OptionalSchema = z.object({
  name: z.string(),
  age: z.number().optional(),
});

it('correctly handles optional properties', () => {
  const schema = canonize(OptionalSchema);
  expect(schema.parse({ name: 'Alice' })).toEqual({ name: 'Alice' });
});

it('correctly handles present optional properties', () => {
  const schema = canonize(OptionalSchema);
  expect(schema.parse({ name: 'Alice', age: 30 })).toEqual({
    name: 'Alice',
    age: 30,
  });
});

it('correctly coerces optional properties', () => {
  const schema = canonize(OptionalSchema);
  expect(schema.parse({ name: 'Alice', age: '30' })).toEqual({
    name: 'Alice',
    age: 30,
  });
});

// Nested objects
const NestedSchema = z.object({
  user: z.object({
    name: z.string(),
    age: z.number(),
  }),
});

it('correctly handles nested objects', () => {
  const schema = canonize(NestedSchema);
  expect(schema.parse({ user: { name: 'Alice', age: 30 } })).toEqual({
    user: { name: 'Alice', age: 30 },
  });
});

it('correctly coerces nested object properties', () => {
  const schema = canonize(NestedSchema);
  expect(schema.parse({ user: { name: 123, age: '30' } })).toEqual({
    user: { name: '123', age: 30 },
  });
});

it('correctly handles deeply nested objects', () => {
  const DeepSchema = z.object({
    level1: z.object({
      level2: z.object({
        level3: z.object({
          value: z.string(),
        }),
      }),
    }),
  });
  const schema = canonize(DeepSchema);
  expect(schema.parse({ level1: { level2: { level3: { value: '42' } } } })).toEqual({
    level1: { level2: { level3: { value: '42' } } },
  });
});

// Arrays in properties
const ArraySchema = z.object({
  name: z.string(),
  tags: z.array(z.string()),
});

it('correctly handles array properties', () => {
  const schema = canonize(ArraySchema);
  expect(schema.parse({ name: 'Alice', tags: ['a', 'b', 'c'] })).toEqual({
    name: 'Alice',
    tags: ['a', 'b', 'c'],
  });
});

it('correctly coerces array elements', () => {
  const schema = canonize(ArraySchema);
  expect(schema.parse({ name: 'Alice', tags: [1, 2, 3] })).toEqual({
    name: 'Alice',
    tags: ['1', '2', '3'],
  });
});

it('correctly handles empty array properties', () => {
  const schema = canonize(ArraySchema);
  expect(schema.parse({ name: 'Alice', tags: [] })).toEqual({
    name: 'Alice',
    tags: [],
  });
});

// Mixed property types
const MixedSchema = z.object({
  name: z.string(),
  age: z.number(),
  active: z.boolean(),
  data: z.null(),
});

it('correctly handles mixed property types', () => {
  const schema = canonize(MixedSchema);
  expect(schema.parse({ name: 'Alice', age: 30, active: true, data: null })).toEqual({
    name: 'Alice',
    age: 30,
    active: true,
    data: null,
  });
});

it('correctly coerces mixed property types', () => {
  const schema = canonize(MixedSchema);
  expect(schema.parse({ name: 123, age: '30', active: 1, data: 0 })).toEqual({
    name: '123',
    age: 30,
    active: true,
    data: null,
  });
});

// From strings - JSON.parse
it('correctly parses valid JSON string', () => {
  const schema = canonize(PersonSchema);
  expect(schema.parse('{"name":"Alice","age":30}')).toEqual({
    name: 'Alice',
    age: 30,
  });
});

it('correctly parses and coerces from JSON string', () => {
  const schema = canonize(PersonSchema);
  expect(schema.parse('{"name":"Alice","age":"30"}')).toEqual({
    name: 'Alice',
    age: 30,
  });
});

it('throws on invalid JSON string', () => {
  const schema = canonize(PersonSchema);
  expect(() => schema.parse('not json')).toThrow();
});

it('throws on empty JSON string', () => {
  const schema = canonize(PersonSchema);
  expect(() => schema.parse('')).toThrow();
});

it('throws on JSON array string when object expected', () => {
  const schema = canonize(PersonSchema);
  expect(() => schema.parse('[1,2,3]')).toThrow();
});

// From null
it('throws when null provided for required fields', () => {
  const schema = canonize(PersonSchema);
  expect(() => schema.parse(null)).toThrow();
});

// From arrays
it('converts array to object with numeric keys', () => {
  const AnyObjectSchema = z.record(z.string(), z.unknown());
  const schema = canonize(AnyObjectSchema);
  expect(schema.parse(['a', 'b', 'c'])).toEqual({ 0: 'a', 1: 'b', 2: 'c' });
});

it('throws when array provided for structured object', () => {
  const schema = canonize(PersonSchema);
  expect(() => schema.parse(['Alice', 30])).toThrow();
});

// Partial schemas
const PartialPersonSchema = PersonSchema.partial();

it('correctly handles partial schemas with some properties', () => {
  const schema = canonize(PartialPersonSchema);
  expect(schema.parse({ name: 'Alice' })).toEqual({ name: 'Alice' });
});

it('correctly handles partial schemas with no properties', () => {
  const schema = canonize(PartialPersonSchema);
  expect(schema.parse({})).toEqual({});
});

it('correctly handles partial schemas with all properties', () => {
  const schema = canonize(PartialPersonSchema);
  expect(schema.parse({ name: 'Alice', age: 30 })).toEqual({
    name: 'Alice',
    age: 30,
  });
});

// toJSON() method handling
it('correctly handles object with toJSON method', () => {
  const schema = canonize(PersonSchema);
  const obj = {
    toJSON() {
      return { name: 'Alice', age: 30 };
    },
  };
  expect(schema.parse(obj)).toEqual({ name: 'Alice', age: 30 });
});

it('correctly handles object with toJSON returning JSON string', () => {
  const schema = canonize(PersonSchema);
  const obj = {
    toJSON() {
      return '{"name":"Alice","age":30}';
    },
  };
  expect(schema.parse(obj)).toEqual({ name: 'Alice', age: 30 });
});

it('correctly handles Date with toJSON method', () => {
  const DateSchema = z.object({ timestamp: z.string() });
  const schema = canonize(DateSchema);
  const date = new Date('2024-01-15T10:30:00.000Z');
  expect(schema.parse({ timestamp: date })).toEqual({
    timestamp: '2024-01-15T10:30:00.000Z',
  });
});

it('correctly handles nested objects with toJSON', () => {
  const NestedSchema = z.object({
    user: z.object({ name: z.string() }),
  });
  const schema = canonize(NestedSchema);
  const obj = {
    user: {
      name: 'Alice',
      toJSON() {
        return { name: 'Bob' };
      },
    },
  };
  expect(schema.parse(obj)).toEqual({ user: { name: 'Bob' } });
});

// Symbol.toPrimitive handling for property values
it('correctly handles property with Symbol.toPrimitive for string', () => {
  const schema = canonize(PersonSchema);
  const nameObj = {
    [Symbol.toPrimitive](hint: string) {
      return hint === 'string' ? 'Alice' : 'Alice';
    },
  };
  expect(schema.parse({ name: nameObj, age: 30 })).toEqual({
    name: 'Alice',
    age: 30,
  });
});

it('correctly handles property with Symbol.toPrimitive for number', () => {
  const schema = canonize(PersonSchema);
  const ageObj = {
    [Symbol.toPrimitive](hint: string) {
      return hint === 'number' ? 30 : 30;
    },
  };
  expect(schema.parse({ name: 'Alice', age: ageObj })).toEqual({
    name: 'Alice',
    age: 30,
  });
});

// toString() handling for property values
it('correctly handles property with custom toString', () => {
  const schema = canonize(PersonSchema);
  const nameObj = {
    toString() {
      return 'Alice';
    },
  };
  expect(schema.parse({ name: nameObj, age: 30 })).toEqual({
    name: 'Alice',
    age: 30,
  });
});

// Empty objects with required fields
it('throws on empty object with required fields', () => {
  const schema = canonize(PersonSchema);
  expect(() => schema.parse({})).toThrow();
});

// Record schemas
const RecordSchema = z.record(z.string(), z.number());

it('correctly handles record schema', () => {
  const schema = canonize(RecordSchema);
  expect(schema.parse({ a: 1, b: 2, c: 3 })).toEqual({ a: 1, b: 2, c: 3 });
});

it('correctly coerces record values', () => {
  const schema = canonize(RecordSchema);
  expect(schema.parse({ a: '1', b: '2', c: '3' })).toEqual({
    a: 1,
    b: 2,
    c: 3,
  });
});

it('correctly handles empty record', () => {
  const schema = canonize(RecordSchema);
  expect(schema.parse({})).toEqual({});
});

// Empty array to empty object
it('correctly coerces empty array to empty object', () => {
  const schema = canonize(RecordSchema);
  expect(schema.parse([])).toEqual({});
});

it('correctly coerces empty array to empty partial object', () => {
  const schema = canonize(PartialPersonSchema);
  expect(schema.parse([])).toEqual({});
});

// Array of key-value pairs to object
it('correctly coerces array of key-value pairs to object', () => {
  const schema = canonize(RecordSchema);
  expect(
    schema.parse([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]),
  ).toEqual({ a: 1, b: 2, c: 3 });
});

it('correctly coerces array of pairs with type coercion', () => {
  const schema = canonize(RecordSchema);
  expect(
    schema.parse([
      ['a', '1'],
      ['b', '2'],
    ]),
  ).toEqual({ a: 1, b: 2 });
});

it('correctly handles array of pairs for structured object', () => {
  const schema = canonize(PersonSchema);
  expect(
    schema.parse([
      ['name', 'Alice'],
      ['age', 30],
    ]),
  ).toEqual({ name: 'Alice', age: 30 });
});

// Object with null prototype
it('correctly handles Object.create(null)', () => {
  const schema = canonize(RecordSchema);
  const obj = Object.create(null);
  obj.a = 1;
  obj.b = 2;
  expect(schema.parse(obj)).toEqual({ a: 1, b: 2 });
});

it('correctly coerces values in null-prototype object', () => {
  const schema = canonize(RecordSchema);
  const obj = Object.create(null);
  obj.a = '1';
  obj.b = '2';
  expect(schema.parse(obj)).toEqual({ a: 1, b: 2 });
});

// Object with getters/setters
it('correctly handles object with getters', () => {
  const schema = canonize(PersonSchema);
  const obj = {
    get name() {
      return 'Alice';
    },
    age: 30,
  };
  expect(schema.parse(obj)).toEqual({ name: 'Alice', age: 30 });
});

it('correctly handles object with setters', () => {
  const schema = canonize(PersonSchema);
  let _name = 'Alice';
  const obj = {
    get name() {
      return _name;
    },
    set name(value) {
      _name = value;
    },
    age: 30,
  };
  expect(schema.parse(obj)).toEqual({ name: 'Alice', age: 30 });
});

// Frozen objects
it('correctly handles frozen object', () => {
  const schema = canonize(PersonSchema);
  const frozen = Object.freeze({ name: 'Alice', age: 30 });
  expect(schema.parse(frozen)).toEqual({ name: 'Alice', age: 30 });
});

it('correctly coerces properties in frozen object', () => {
  const schema = canonize(PersonSchema);
  const frozen = Object.freeze({ name: 123, age: '30' });
  expect(schema.parse(frozen)).toEqual({ name: '123', age: 30 });
});

// Sealed objects
it('correctly handles sealed object', () => {
  const schema = canonize(PersonSchema);
  const sealed = Object.seal({ name: 'Alice', age: 30 });
  expect(schema.parse(sealed)).toEqual({ name: 'Alice', age: 30 });
});

// Objects with symbol keys
it('correctly ignores symbol keys', () => {
  const schema = canonize(RecordSchema);
  const sym = Symbol('test');
  const obj = { a: 1, [sym]: 999 };
  expect(schema.parse(obj)).toEqual({ a: 1 });
});

// Objects with non-enumerable properties
it('correctly ignores non-enumerable properties', () => {
  const schema = canonize(RecordSchema);
  const obj = { a: 1 };
  Object.defineProperty(obj, 'b', {
    value: 2,
    enumerable: false,
  });
  expect(schema.parse(obj)).toEqual({ a: 1 });
});

// Circular references
it('handles circular references gracefully', () => {
  const schema = canonize(RecordSchema);
  const obj: any = { a: 1 };
  obj.self = obj;
  // Should either throw or handle gracefully
  expect(() => schema.parse(obj)).toThrow();
});

// Map to object (record schema)
it('correctly coerces Map to object', () => {
  const schema = canonize(RecordSchema);
  const map = new Map([
    ['a', 1],
    ['b', 2],
  ]);
  expect(schema.parse(map)).toEqual({ a: 1, b: 2 });
});

it('correctly coerces Map with type coercion', () => {
  const schema = canonize(RecordSchema);
  const map = new Map([
    ['a', '1'],
    ['b', '2'],
  ]);
  expect(schema.parse(map)).toEqual({ a: 1, b: 2 });
});

// Map to object (structured object schema)
it('correctly coerces Map to structured object schema', () => {
  const schema = canonize(PersonSchema);
  const map = new Map([
    ['name', 'Alice'],
    ['age', '30'],
  ]);
  expect(schema.parse(map)).toEqual({ name: 'Alice', age: 30 });
});

it('correctly coerces Map with coercion to structured object', () => {
  const schema = canonize(PersonSchema);
  const map = new Map([
    ['name', 123],
    ['age', '42'],
  ]);
  expect(schema.parse(map)).toEqual({ name: '123', age: 42 });
});

// Set to object (record schema)
it('correctly coerces Set to object with indices', () => {
  const schema = canonize(RecordSchema);
  const set = new Set([1, 2, 3]);
  expect(schema.parse(set)).toEqual({ 0: 1, 1: 2, 2: 3 });
});

// Set to object (structured object schema)
it('correctly coerces Set to structured object with numeric keys', () => {
  const NumericKeysSchema = z.object({
    '0': z.string(),
    '1': z.string(),
  });
  const schema = canonize(NumericKeysSchema);
  const set = new Set(['Alice', '30']);
  expect(schema.parse(set)).toEqual({ 0: 'Alice', 1: '30' });
});

it('correctly coerces Set with type coercion to object', () => {
  const NumericKeysSchema = z.object({
    '0': z.number(),
    '1': z.number(),
  });
  const schema = canonize(NumericKeysSchema);
  const set = new Set(['10', '20']);
  expect(schema.parse(set)).toEqual({ 0: 10, 1: 20 });
});

// Deeply nested objects
it('correctly handles deeply nested objects', () => {
  const DeepSchema = z.object({
    a: z.object({
      b: z.object({
        c: z.object({
          d: z.object({
            e: z.string(),
          }),
        }),
      }),
    }),
  });
  const schema = canonize(DeepSchema);
  expect(schema.parse({ a: { b: { c: { d: { e: '42' } } } } })).toEqual({
    a: { b: { c: { d: { e: '42' } } } },
  });
});

it('correctly coerces deeply nested values', () => {
  const DeepSchema = z.object({
    a: z.object({
      b: z.object({
        c: z.number(),
      }),
    }),
  });
  const schema = canonize(DeepSchema);
  expect(schema.parse({ a: { b: { c: '123' } } })).toEqual({
    a: { b: { c: 123 } },
  });
});

// Objects with array-like properties
it('correctly handles object with array-like properties', () => {
  const schema = canonize(RecordSchema);
  const arrayLike = { 0: 1, 1: 2, 2: 3, length: 3 };
  expect(schema.parse(arrayLike)).toEqual({ 0: 1, 1: 2, 2: 3, length: 3 });
});

// Zod wrappers - .optional()
it('correctly handles optional object with value', () => {
  const schema = canonize(PersonSchema.optional());
  expect(schema.parse({ name: 'Alice', age: 30 })).toEqual({ name: 'Alice', age: 30 });
});

it('correctly handles optional object with undefined', () => {
  const schema = canonize(PersonSchema.optional());
  expect(schema.parse(undefined)).toBe(undefined);
});

it('correctly coerces properties in optional object', () => {
  const schema = canonize(PersonSchema.optional());
  expect(schema.parse({ name: 123, age: '30' })).toEqual({ name: '123', age: 30 });
});

// Zod wrappers - .nullable()
it('correctly handles nullable object with value', () => {
  const schema = canonize(PersonSchema.nullable());
  expect(schema.parse({ name: 'Alice', age: 30 })).toEqual({ name: 'Alice', age: 30 });
});

it('correctly handles nullable object with null', () => {
  const schema = canonize(PersonSchema.nullable());
  expect(schema.parse(null)).toBe(null);
});

it('correctly coerces properties in nullable object', () => {
  const schema = canonize(PersonSchema.nullable());
  expect(schema.parse({ name: 123, age: '30' })).toEqual({ name: '123', age: 30 });
});

// Zod wrappers - .default()
it('correctly handles default object with value', () => {
  const schema = canonize(PersonSchema.default({ name: 'Default', age: 0 }));
  expect(schema.parse({ name: 'Alice', age: 30 })).toEqual({ name: 'Alice', age: 30 });
});

it('correctly uses default when undefined', () => {
  const schema = canonize(PersonSchema.default({ name: 'Default', age: 0 }));
  expect(schema.parse(undefined)).toEqual({ name: 'Default', age: 0 });
});

it('correctly coerces with default', () => {
  const schema = canonize(PersonSchema.default({ name: 'Default', age: 0 }));
  expect(schema.parse({ name: 123, age: '30' })).toEqual({ name: '123', age: 30 });
});

// Zod wrappers - .catch()
it('correctly handles catch object with valid value', () => {
  const schema = canonize(PersonSchema.catch({ name: 'Fallback', age: 0 }));
  expect(schema.parse({ name: 'Alice', age: 30 })).toEqual({ name: 'Alice', age: 30 });
});

it('correctly coerces with catch', () => {
  const schema = canonize(PersonSchema.catch({ name: 'Fallback', age: 0 }));
  expect(schema.parse({ name: 123, age: '30' })).toEqual({ name: '123', age: 30 });
});

// Non-plain object types - Date with enumerable properties
it('correctly converts Date with enumerable properties to object', () => {
  const DatePropsSchema = z.object({
    foo: z.number(),
    bar: z.number(),
  });
  const schema = canonize(DatePropsSchema);
  const date: any = new Date('2024-01-15');
  date.foo = '123';
  date.bar = '456';
  expect(schema.parse(date)).toEqual({ foo: 123, bar: 456 });
});

// Non-plain object types - RegExp with enumerable properties
it('correctly converts RegExp with enumerable properties to object', () => {
  const RegexPropsSchema = z.object({
    count: z.number(),
    enabled: z.number(),
  });
  const schema = canonize(RegexPropsSchema);
  const regex: any = /test/;
  regex.count = '5';
  regex.enabled = '1';
  expect(schema.parse(regex)).toEqual({ count: 5, enabled: 1 });
});

// Non-plain object types - Error with enumerable properties
it('correctly converts Error with enumerable properties to object', () => {
  const ErrorPropsSchema = z.object({
    code: z.number(),
    statusCode: z.number(),
  });
  const schema = canonize(ErrorPropsSchema);
  const error: any = new Error('test error');
  error.code = '404';
  error.statusCode = '500';
  expect(schema.parse(error)).toEqual({ code: 404, statusCode: 500 });
});

// Non-plain object types - Custom class instance
it('correctly converts custom class instance to object', () => {
  class CustomClass {
    public name: string = 'test';
    public age: number = 42;
  }
  const schema = canonize(PersonSchema);
  const instance = new CustomClass();
  instance.name = 'Alice';
  instance.age = 30;
  expect(schema.parse(instance)).toEqual({ name: 'Alice', age: 30 });
});

// Non-plain object types - Custom class with methods (ignored)
it('correctly ignores methods when converting class instance', () => {
  class CustomClass {
    public count: number = 10;
    public value: number = 30;
    public method() {
      return 'ignored';
    }
  }
  const schema = canonize(RecordSchema);
  const instance = new CustomClass();
  instance.count = 5;
  instance.value = 100;
  // Methods are not enumerable, so they're ignored
  const result = schema.parse(instance);
  expect(result).toEqual({ count: 5, value: 100 });
});

// Non-plain object types - TypedArray with enumerable properties
it('correctly converts TypedArray with enumerable properties to object', () => {
  const schema = canonize(RecordSchema);
  const arr: any = new Uint8Array([1, 2, 3]);
  arr.custom1 = '10';
  arr.custom2 = '20';
  // TypedArray indices are enumerable, so they're included
  expect(schema.parse(arr)).toEqual({ 0: 1, 1: 2, 2: 3, custom1: 10, custom2: 20 });
});
