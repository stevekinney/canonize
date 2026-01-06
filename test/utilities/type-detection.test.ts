import { describe, expect, it } from 'bun:test';
import * as z from 'zod';

import { ZodType } from '../../src/constants.js';
import {
  getZodTypeName,
  isArrayLike,
  isIterable,
  isPlainObject,
  isZodType,
  unwrapSchema,
} from '../../src/utilities/type-detection.js';

describe('getZodTypeName', () => {
  it('returns string for z.string()', () => {
    expect(getZodTypeName(z.string())).toBe('string');
  });

  it('returns number for z.number()', () => {
    expect(getZodTypeName(z.number())).toBe('number');
  });

  it('returns boolean for z.boolean()', () => {
    expect(getZodTypeName(z.boolean())).toBe('boolean');
  });

  it('returns date for z.date()', () => {
    expect(getZodTypeName(z.date())).toBe('date');
  });

  it('returns bigint for z.bigint()', () => {
    expect(getZodTypeName(z.bigint())).toBe('bigint');
  });

  it('returns null for z.null()', () => {
    expect(getZodTypeName(z.null())).toBe('null');
  });

  it('returns undefined for z.undefined()', () => {
    expect(getZodTypeName(z.undefined())).toBe('undefined');
  });

  it('returns nan for z.nan()', () => {
    expect(getZodTypeName(z.nan())).toBe('nan');
  });

  it('returns array for z.array()', () => {
    expect(getZodTypeName(z.array(z.string()))).toBe('array');
  });

  it('returns object for z.object()', () => {
    expect(getZodTypeName(z.object({ foo: z.string() }))).toBe('object');
  });

  it('returns tuple for z.tuple()', () => {
    expect(getZodTypeName(z.tuple([z.string(), z.number()]))).toBe('tuple');
  });

  it('returns record for z.record()', () => {
    expect(getZodTypeName(z.record(z.string(), z.number()))).toBe('record');
  });

  it('returns enum for z.enum()', () => {
    expect(getZodTypeName(z.enum(['a', 'b', 'c']))).toBe('enum');
  });

  it('returns enum for z.nativeEnum() in Zod v4', () => {
    enum TestEnum {
      A = 'a',
      B = 'b',
    }
    // In Zod v4, nativeEnum uses the same 'enum' type internally
    expect(getZodTypeName(z.nativeEnum(TestEnum))).toBe('enum');
  });

  it('returns literal for z.literal()', () => {
    expect(getZodTypeName(z.literal('test'))).toBe('literal');
  });

  it('returns union for z.union()', () => {
    expect(getZodTypeName(z.union([z.string(), z.number()]))).toBe('union');
  });

  it('returns union for z.discriminatedUnion() in Zod v4', () => {
    const schema = z.discriminatedUnion('type', [
      z.object({ type: z.literal('a'), value: z.string() }),
      z.object({ type: z.literal('b'), count: z.number() }),
    ]);
    // In Zod v4, discriminatedUnion uses the same 'union' type internally
    expect(getZodTypeName(schema)).toBe('union');
  });

  it('returns intersection for z.intersection()', () => {
    expect(
      getZodTypeName(z.intersection(z.object({ a: z.string() }), z.object({ b: z.number() }))),
    ).toBe('intersection');
  });

  it('returns map for z.map()', () => {
    expect(getZodTypeName(z.map(z.string(), z.number()))).toBe('map');
  });

  it('returns set for z.set()', () => {
    expect(getZodTypeName(z.set(z.string()))).toBe('set');
  });

  it('returns optional for z.optional()', () => {
    expect(getZodTypeName(z.string().optional())).toBe('optional');
  });

  it('returns nullable for z.nullable()', () => {
    expect(getZodTypeName(z.string().nullable())).toBe('nullable');
  });

  it('returns default for z.default()', () => {
    expect(getZodTypeName(z.string().default('test'))).toBe('default');
  });

  it('returns catch for z.catch()', () => {
    expect(getZodTypeName(z.string().catch('fallback'))).toBe('catch');
  });

  it('returns lazy for z.lazy()', () => {
    expect(getZodTypeName(z.lazy(() => z.string()))).toBe('lazy');
  });

  it('returns readonly for z.readonly()', () => {
    expect(getZodTypeName(z.object({ a: z.string() }).readonly())).toBe('readonly');
  });

  it('returns any for z.any()', () => {
    expect(getZodTypeName(z.any())).toBe('any');
  });

  it('returns unknown for z.unknown()', () => {
    expect(getZodTypeName(z.unknown())).toBe('unknown');
  });

  it('returns never for z.never()', () => {
    expect(getZodTypeName(z.never())).toBe('never');
  });

  it('handles empty string when no type is found', () => {
    const fakeSchema = { _def: {} } as z.ZodTypeAny;
    expect(getZodTypeName(fakeSchema)).toBe('');
  });
});

describe('isZodType', () => {
  it('returns true for matching types', () => {
    expect(isZodType(z.string(), 'string')).toBe(true);
    expect(isZodType(z.number(), 'number')).toBe(true);
    expect(isZodType(z.boolean(), 'boolean')).toBe(true);
    expect(isZodType(z.array(z.string()), 'array')).toBe(true);
    expect(isZodType(z.object({ a: z.string() }), 'object')).toBe(true);
  });

  it('returns false for non-matching types', () => {
    expect(isZodType(z.string(), 'number')).toBe(false);
    expect(isZodType(z.number(), 'string')).toBe(false);
    expect(isZodType(z.boolean(), 'array')).toBe(false);
    expect(isZodType(z.array(z.string()), 'object')).toBe(false);
  });

  it('works with nativeEnum type (uses enum in Zod v4)', () => {
    enum TestEnum {
      A = 'a',
      B = 'b',
    }
    // In Zod v4, nativeEnum reports as 'enum'
    expect(isZodType(z.nativeEnum(TestEnum), ZodType.ENUM)).toBe(true);
  });

  it('works with discriminatedUnion type (uses union in Zod v4)', () => {
    const schema = z.discriminatedUnion('type', [
      z.object({ type: z.literal('a'), value: z.string() }),
      z.object({ type: z.literal('b'), count: z.number() }),
    ]);
    // In Zod v4, discriminatedUnion reports as 'union'
    expect(isZodType(schema, ZodType.UNION)).toBe(true);
  });

  it('works with wrapped types', () => {
    expect(isZodType(z.string().optional(), ZodType.OPTIONAL)).toBe(true);
    expect(isZodType(z.string().nullable(), ZodType.NULLABLE)).toBe(true);
    expect(isZodType(z.string().default('x'), ZodType.DEFAULT)).toBe(true);
    expect(isZodType(z.string().catch('x'), ZodType.CATCH)).toBe(true);
  });
});

describe('unwrapSchema', () => {
  it('returns schema unchanged if no wrapper', () => {
    const schema = z.string();
    expect(unwrapSchema(schema)).toBe(schema);
  });

  it('unwraps optional', () => {
    const inner = z.string();
    const wrapped = inner.optional();
    const unwrapped = unwrapSchema(wrapped);
    expect(getZodTypeName(unwrapped)).toBe('string');
  });

  it('unwraps nullable', () => {
    const inner = z.number();
    const wrapped = inner.nullable();
    const unwrapped = unwrapSchema(wrapped);
    expect(getZodTypeName(unwrapped)).toBe('number');
  });

  it('unwraps default', () => {
    const inner = z.boolean();
    const wrapped = inner.default(true);
    const unwrapped = unwrapSchema(wrapped);
    expect(getZodTypeName(unwrapped)).toBe('boolean');
  });

  it('unwraps catch', () => {
    const inner = z.date();
    const wrapped = inner.catch(new Date());
    const unwrapped = unwrapSchema(wrapped);
    expect(getZodTypeName(unwrapped)).toBe('date');
  });

  it('unwraps readonly', () => {
    const inner = z.object({ a: z.string() });
    const wrapped = inner.readonly();
    const unwrapped = unwrapSchema(wrapped);
    expect(getZodTypeName(unwrapped)).toBe('object');
  });

  it('unwraps multiple nested wrappers', () => {
    const inner = z.string();
    const wrapped = inner.optional().nullable().default(null);
    const unwrapped = unwrapSchema(wrapped);
    expect(getZodTypeName(unwrapped)).toBe('string');
  });

  it('unwraps deeply nested optional/nullable', () => {
    const inner = z.number();
    const wrapped = inner.optional().nullable().optional().nullable();
    const unwrapped = unwrapSchema(wrapped);
    expect(getZodTypeName(unwrapped)).toBe('number');
  });

  it('unwraps catch wrapping default wrapping nullable', () => {
    const inner = z.string();
    const wrapped = inner.nullable().default(null).catch('fallback');
    const unwrapped = unwrapSchema(wrapped);
    expect(getZodTypeName(unwrapped)).toBe('string');
  });

  it('unwraps readonly wrapping optional', () => {
    const inner = z.array(z.number());
    const wrapped = inner.optional().readonly();
    const unwrapped = unwrapSchema(wrapped);
    expect(getZodTypeName(unwrapped)).toBe('array');
  });

  it('unwraps all wrapper types in complex combinations', () => {
    const inner = z.object({ x: z.number() });
    const wrapped = inner.readonly().nullable().optional().default(null).catch({ x: 0 });
    const unwrapped = unwrapSchema(wrapped);
    expect(getZodTypeName(unwrapped)).toBe('object');
  });

  it('handles lazy schemas without unwrapping them', () => {
    const schema = z.lazy(() => z.string());
    const unwrapped = unwrapSchema(schema);
    expect(getZodTypeName(unwrapped)).toBe('lazy');
  });

  it('unwraps wrapper around lazy', () => {
    const schema = z.lazy(() => z.string()).optional();
    const unwrapped = unwrapSchema(schema);
    expect(getZodTypeName(unwrapped)).toBe('lazy');
  });
});

describe('isPlainObject', () => {
  it('returns true for plain objects', () => {
    expect(isPlainObject({})).toBe(true);
    expect(isPlainObject({ a: 1 })).toBe(true);
    expect(isPlainObject({ nested: { b: 2 } })).toBe(true);
  });

  it('returns true for Object.create(null) objects', () => {
    const obj = Object.create(null);
    obj.foo = 'bar';
    expect(isPlainObject(obj)).toBe(true);
  });

  it('returns false for null', () => {
    expect(isPlainObject(null)).toBe(false);
  });

  it('returns false for undefined', () => {
    expect(isPlainObject(undefined)).toBe(false);
  });

  it('returns false for primitives', () => {
    expect(isPlainObject('string')).toBe(false);
    expect(isPlainObject(123)).toBe(false);
    expect(isPlainObject(true)).toBe(false);
    expect(isPlainObject(Symbol('test'))).toBe(false);
    expect(isPlainObject(BigInt(123))).toBe(false);
  });

  it('returns false for arrays', () => {
    expect(isPlainObject([])).toBe(false);
    expect(isPlainObject([1, 2, 3])).toBe(false);
  });

  it('returns false for Date instances', () => {
    expect(isPlainObject(new Date())).toBe(false);
  });

  it('returns false for Map instances', () => {
    expect(isPlainObject(new Map())).toBe(false);
  });

  it('returns false for Set instances', () => {
    expect(isPlainObject(new Set())).toBe(false);
  });

  it('returns false for RegExp instances', () => {
    expect(isPlainObject(/test/)).toBe(false);
    expect(isPlainObject(new RegExp('test'))).toBe(false);
  });

  it('returns false for Error instances', () => {
    expect(isPlainObject(new Error('test'))).toBe(false);
    expect(isPlainObject(new TypeError('test'))).toBe(false);
  });

  it('returns false for TypedArrays', () => {
    expect(isPlainObject(new Uint8Array([1, 2, 3]))).toBe(false);
    expect(isPlainObject(new Int32Array([1, 2, 3]))).toBe(false);
    expect(isPlainObject(new Float64Array([1.5, 2.5]))).toBe(false);
    expect(isPlainObject(new ArrayBuffer(8))).toBe(false);
    expect(isPlainObject(new DataView(new ArrayBuffer(8)))).toBe(false);
  });

  it('returns false for custom class instances', () => {
    class Custom {
      value = 1;
    }
    expect(isPlainObject(new Custom())).toBe(false);
  });

  it('returns false for functions', () => {
    expect(isPlainObject(() => {})).toBe(false);
    expect(isPlainObject(function test() {})).toBe(false);
  });

  it('returns false for WeakMap and WeakSet', () => {
    expect(isPlainObject(new WeakMap())).toBe(false);
    expect(isPlainObject(new WeakSet())).toBe(false);
  });

  it('returns false for Promise instances', () => {
    expect(isPlainObject(Promise.resolve())).toBe(false);
  });
});

describe('isArrayLike', () => {
  it('returns true for array-like objects with length', () => {
    expect(isArrayLike({ length: 0 })).toBe(true);
    expect(isArrayLike({ length: 5 })).toBe(true);
    expect(isArrayLike({ 0: 'a', 1: 'b', length: 2 })).toBe(true);
  });

  it('returns false for plain objects without length', () => {
    expect(isArrayLike({})).toBe(false);
    expect(isArrayLike({ a: 1 })).toBe(false);
  });

  it('returns false for objects with non-numeric length', () => {
    expect(isArrayLike({ length: 'five' })).toBe(false);
    expect(isArrayLike({ length: null })).toBe(false);
    expect(isArrayLike({ length: undefined })).toBe(false);
  });

  it('returns false for objects with negative length', () => {
    expect(isArrayLike({ length: -1 })).toBe(false);
  });

  it('returns false for actual arrays (not plain objects)', () => {
    expect(isArrayLike([])).toBe(false);
    expect(isArrayLike([1, 2, 3])).toBe(false);
  });

  it('returns false for strings (not plain objects)', () => {
    expect(isArrayLike('hello')).toBe(false);
  });

  it('returns false for non-objects', () => {
    expect(isArrayLike(null)).toBe(false);
    expect(isArrayLike(undefined)).toBe(false);
    expect(isArrayLike(123)).toBe(false);
  });

  it('works with Object.create(null) objects', () => {
    const obj = Object.create(null);
    obj.length = 3;
    expect(isArrayLike(obj)).toBe(true);
  });
});

describe('isIterable', () => {
  it('returns true for arrays', () => {
    expect(isIterable([])).toBe(true);
    expect(isIterable([1, 2, 3])).toBe(true);
  });

  it('returns true for strings', () => {
    expect(isIterable('')).toBe(true);
    expect(isIterable('hello')).toBe(true);
  });

  it('returns true for Sets', () => {
    expect(isIterable(new Set())).toBe(true);
    expect(isIterable(new Set([1, 2, 3]))).toBe(true);
  });

  it('returns true for Maps', () => {
    expect(isIterable(new Map())).toBe(true);
    expect(isIterable(new Map([['a', 1]]))).toBe(true);
  });

  it('returns true for TypedArrays', () => {
    expect(isIterable(new Uint8Array([1, 2, 3]))).toBe(true);
    expect(isIterable(new Int32Array([1, 2, 3]))).toBe(true);
  });

  it('returns true for generators', () => {
    function* gen() {
      yield 1;
      yield 2;
    }
    expect(isIterable(gen())).toBe(true);
  });

  it('returns true for objects with Symbol.iterator', () => {
    const customIterable = {
      *[Symbol.iterator]() {
        yield 1;
        yield 2;
      },
    };
    expect(isIterable(customIterable)).toBe(true);
  });

  it('returns false for null', () => {
    expect(isIterable(null)).toBe(false);
  });

  it('returns false for undefined', () => {
    expect(isIterable(undefined)).toBe(false);
  });

  it('returns false for numbers', () => {
    expect(isIterable(123)).toBe(false);
    expect(isIterable(NaN)).toBe(false);
  });

  it('returns false for booleans', () => {
    expect(isIterable(true)).toBe(false);
    expect(isIterable(false)).toBe(false);
  });

  it('returns false for plain objects without iterator', () => {
    expect(isIterable({})).toBe(false);
    expect(isIterable({ a: 1 })).toBe(false);
  });

  it('returns false for functions', () => {
    expect(isIterable(() => {})).toBe(false);
  });

  it('returns false for symbols', () => {
    expect(isIterable(Symbol('test'))).toBe(false);
  });

  it('handles objects with non-function Symbol.iterator', () => {
    const obj = { [Symbol.iterator]: 'not a function' };
    expect(isIterable(obj)).toBe(false);
  });

  it('returns true for NodeList-like iterables', () => {
    // Simulating a NodeList-like object
    const nodeLike = {
      0: 'node1',
      1: 'node2',
      length: 2,
      *[Symbol.iterator]() {
        for (let i = 0; i < this.length; i++) {
          yield this[i];
        }
      },
    };
    expect(isIterable(nodeLike)).toBe(true);
  });
});
