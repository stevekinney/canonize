import { describe, expect, it } from 'bun:test';
import * as z from 'zod';

import { coerceToArray } from '../src/coercers/array.js';
import { coerceToBoolean } from '../src/coercers/boolean.js';
import { coerceToDate } from '../src/coercers/date.js';
import { coerceToDiscriminatedUnion } from '../src/coercers/discriminated-union.js';
import { coerceToEnum, coerceToNativeEnum } from '../src/coercers/enum.js';
import { coerceToIntersection } from '../src/coercers/intersection.js';
import { coerceToLiteral } from '../src/coercers/literal.js';
import { coerceToMap, coerceToSet } from '../src/coercers/map-set.js';
import { coerceToNaN } from '../src/coercers/nan.js';
import { coerceToNumber } from '../src/coercers/number.js';
import { coerceToObject } from '../src/coercers/object.js';
import { coerceToRecord } from '../src/coercers/record.js';
import { coerceToString } from '../src/coercers/string.js';
import { coerceToTuple } from '../src/coercers/tuple.js';
import { coerceToUnion } from '../src/coercers/union.js';
import { CircularTracker } from '../src/utilities/circular.js';

describe('coerceToArray', () => {
  it('throws when the same array instance is revisited', () => {
    const tracker = new CircularTracker();
    const arr: unknown[] = [1, 2, 3];
    tracker.add(arr);

    expect(() => coerceToArray(arr, z.string(), (_index, v) => String(v), tracker)).toThrow(
      'Circular reference',
    );
  });
});

describe('coerceToBoolean', () => {
  it('uses special methods when available', () => {
    const value = {
      valueOf() {
        return 'yes';
      },
    };
    expect(coerceToBoolean(value)).toBe(true);
  });

  it('treats non-empty objects as truthy and empty objects as falsy', () => {
    expect(coerceToBoolean({ a: 1 })).toBe(true);
    expect(coerceToBoolean({})).toBe(false);
  });
});

describe('coerceToDiscriminatedUnion', () => {
  const Alpha = z.object({ kind: z.literal('alpha'), payload: z.string() });
  const Beta = z.object({ kind: z.literal('beta'), count: z.number() });
  const Numeric = z.object({ kind: z.literal(2), value: z.number() });
  const options = [Alpha, Beta, Numeric];

  it('throws when discriminator key is missing', () => {
    expect(() => coerceToDiscriminatedUnion({}, 'kind', options, () => ({}))).toThrow(
      'Missing discriminator key: kind',
    );
  });

  it('swallows errors for exact matches before trying other options', () => {
    expect(() =>
      coerceToDiscriminatedUnion({ kind: 'alpha', payload: 123 }, 'kind', options, () => {
        throw new Error('fail');
      }),
    ).toThrow('No matching discriminated union option');
  });

  it('swallows errors for case-insensitive matches', () => {
    expect(() =>
      coerceToDiscriminatedUnion({ kind: 'BETA', count: 'oops' }, 'kind', options, () => {
        throw new Error('fail');
      }),
    ).toThrow('No matching discriminated union option');
  });

  it('swallows errors for numeric discriminator matches', () => {
    expect(() =>
      coerceToDiscriminatedUnion({ kind: '2', value: 'nope' }, 'kind', options, () => {
        throw new Error('fail');
      }),
    ).toThrow('No matching discriminated union option');
  });
});

describe('coerceToEnum helpers', () => {
  const values = ['red', 'green', 'blue'];
  const entries = { red: 'red', green: 'green', blue: 'blue' };

  it('uses numeric index from array input', () => {
    expect(coerceToEnum([1], values)).toBe('green');
  });

  it('recurses when array contains nested values', () => {
    expect(coerceToEnum([['BLUE']], values)).toBe('blue');
  });

  it('matches strings case-insensitively when entries provided', () => {
    expect(coerceToEnum('GREEN', values, entries)).toBe('green');
  });

  it('treats numeric-looking strings as indexes', () => {
    expect(coerceToEnum('2', values)).toBe('blue');
  });

  it('coerces native enums by key and value', () => {
    const Native = { Red: 'red', Green: 'green' } as const;
    expect(coerceToNativeEnum('Red', Native)).toBe('red');
    expect(coerceToNativeEnum('green', Native)).toBe('green');
  });

  it('coerces zero-padded numeric strings to enum indexes', () => {
    expect(coerceToEnum('001', values)).toBe('green');
  });

  it('coerces native enums by key when values are numeric', () => {
    enum NumericNative {
      Zero,
      One,
    }
    expect(coerceToNativeEnum('ONE', NumericNative)).toBe(NumericNative.One);
  });

  it('coerces native enums by numeric value', () => {
    enum NumericNative {
      Zero,
      One,
    }
    expect(coerceToNativeEnum('1', NumericNative)).toBe(NumericNative.One);
  });

  it('coerces zero-padded numeric strings via numeric native enum values', () => {
    enum NumericNative {
      Zero,
      One,
    }
    expect(coerceToNativeEnum('001', NumericNative)).toBe(NumericNative.One);
  });

  it('throws when value cannot be coerced to native enum', () => {
    enum NumericNative {
      Zero,
      One,
    }
    expect(() => coerceToNativeEnum('missing', NumericNative)).toThrow(
      'Cannot coerce value to native enum',
    );
  });
});

describe('coerceToLiteral', () => {
  it('matches -0 literals using Object.is', () => {
    const result = coerceToLiteral('-0', -0);
    expect(Object.is(result, -0)).toBe(true);
  });
});

describe('coerceToMap / coerceToSet', () => {
  it('detects circular Map inputs', () => {
    const tracker = new CircularTracker();
    const map = new Map([['a', 1]]);
    tracker.add(map);

    expect(() =>
      coerceToMap(
        map,
        z.string(),
        z.number(),
        (k) => k,
        (v) => v,
        tracker,
      ),
    ).toThrow('Circular reference');
  });

  it('throws when string cannot be converted to Map', () => {
    expect(() =>
      coerceToMap(
        'not json',
        z.string(),
        z.string(),
        (k) => k,
        (v) => v,
      ),
    ).toThrow('Cannot convert string to Map');
  });

  it('detects circular Set inputs', () => {
    const tracker = new CircularTracker();
    const set = new Set([1, 2]);
    tracker.add(set);

    expect(() => coerceToSet(set, z.number(), (v) => v, tracker)).toThrow('Circular reference');
  });

  it('reads array JSON strings into Sets', () => {
    const set = coerceToSet('[1,2]', z.number(), (v) => Number(v));
    expect(set.has(1)).toBe(true);
    expect(set.has(2)).toBe(true);
  });

  it('converts object values to Sets', () => {
    const set = coerceToSet({ a: '1', b: '2' }, z.number(), (v) => Number(v));
    expect(set.has(1)).toBe(true);
    expect(set.has(2)).toBe(true);
  });

  it('throws when Set coercion is impossible', () => {
    expect(() => coerceToSet(42 as unknown, z.number(), (v) => v)).toThrow(
      'Cannot convert value to Set',
    );
  });

  it('throws when string cannot be parsed as JSON for Set', () => {
    expect(() => coerceToSet('not json', z.number(), (v) => v)).toThrow(
      'Cannot convert string to Set',
    );
  });
});

describe('coerceToIntersection', () => {
  const leftUnion = z.union([z.string(), z.number()]);
  const rightUnion = z.union([z.number(), z.boolean()]);

  it('returns right result when second attempt succeeds', () => {
    const result = coerceToIntersection(
      '42',
      leftUnion,
      rightUnion,
      (value) => value,
      (value) => (typeof value === 'string' ? Number(value) : value),
    );
    expect(result).toBe(42);
  });

  it('returns original value when neither attempt succeeds', () => {
    const input = Symbol('nope');
    const result = coerceToIntersection(
      input,
      leftUnion,
      rightUnion,
      (value) => value,
      (value) => value,
    );
    expect(result).toBe(input);
  });

  it('returns value for array/object intersections', () => {
    const arraySchema = z.array(z.string());
    const objectSchema = z.object({ length: z.number() });
    const input = ['a', 'b'];
    const result = coerceToIntersection(
      input,
      arraySchema,
      objectSchema,
      (value) => value,
      (value) => value,
    );
    expect(result).toBe(input);
  });

  it('returns value for unrelated intersections', () => {
    const result = coerceToIntersection(
      true,
      z.boolean(),
      z.bigint(),
      (value) => value,
      (value) => value,
    );
    expect(result).toBe(true);
  });
});

describe('coerceToNaN', () => {
  it('does not allow valid numeric strings', () => {
    expect(() => coerceToNaN('42')).toThrow('Cannot coerce valid number to NaN');
  });
});

describe('coerceToNumber', () => {
  it('coerces Date objects via getTime', () => {
    const value = new Date('2024-01-01T00:00:00.000Z');
    expect(coerceToNumber(value)).toBe(value.getTime());
  });

  it('recursively coerces primitives extracted from special methods', () => {
    const value = {
      valueOf() {
        return '42';
      },
    };
    expect(coerceToNumber(value)).toBe(42);
  });
});

describe('coerceToDate edge cases', () => {
  it('recursively parses JSON strings', () => {
    const result = coerceToDate('{"timestamp":1609459200000}');
    expect(result.getTime()).toBe(1609459200000);
  });

  it('returns Invalid Date for strings that fail every parsing strategy', () => {
    const result = coerceToDate('not-even-json');
    expect(isNaN(result.getTime())).toBe(true);
  });

  it('rejects nested single-element arrays', () => {
    const result = coerceToDate([[123]]);
    expect(isNaN(result.getTime())).toBe(true);
  });

  it('requires month information when year is provided', () => {
    const result = coerceToDate({ year: 2024 });
    expect(isNaN(result.getTime())).toBe(true);
  });

  it('uses toString fallback when it returns a meaningful value', () => {
    const result = coerceToDate({
      toString() {
        return '2024-01-15T10:30:00.000Z';
      },
    });
    expect(result.getTime()).toBe(new Date('2024-01-15T10:30:00.000Z').getTime());
  });

  it('falls back when toString throws', () => {
    const value = {
      toString() {
        throw new Error('nope');
      },
    };
    const result = coerceToDate(value);
    expect(isNaN(result.getTime())).toBe(true);
  });
});

describe('coerceToObject', () => {
  it('detects circular references before coercion', () => {
    const tracker = new CircularTracker();
    const value: Record<string, unknown> = {};
    tracker.add(value);

    expect(() => coerceToObject(value, {}, () => ({}), tracker)).toThrow('Circular reference');
  });

  it('enumerates non-plain objects when possible', () => {
    const value = new Date('2024-01-01T00:00:00.000Z') as unknown as {
      foo: string;
    };
    value.foo = 'bar';
    const result = coerceToObject(value, { foo: z.string() }, (_key, val) => val);
    expect(result).toEqual({ foo: 'bar' });
  });

  it('throws when primitives are coerced to objects', () => {
    expect(() => coerceToObject(42, {}, () => ({}))).toThrow('Cannot convert primitive to object');
  });
});

describe('coerceToRecord', () => {
  const passthrough = (_key: string, val: unknown) => val;

  it('detects circular record values', () => {
    const tracker = new CircularTracker();
    const value = { a: 1 };
    tracker.add(value);
    expect(() => coerceToRecord(value, z.any(), passthrough, tracker)).toThrow(
      'Circular reference',
    );
  });

  it('detects circular values in array pairs', () => {
    const tracker = new CircularTracker();
    const shared: Record<string, unknown> = {};
    tracker.add(shared);
    expect(() => coerceToRecord([['a', shared]], z.any(), passthrough, tracker)).toThrow(
      'Circular reference',
    );
  });

  it('detects circular values in numeric arrays', () => {
    const tracker = new CircularTracker();
    const shared: Record<string, unknown> = {};
    tracker.add(shared);
    expect(() => coerceToRecord([shared], z.any(), passthrough, tracker)).toThrow(
      'Circular reference',
    );
  });

  it('detects circular values in Maps', () => {
    const tracker = new CircularTracker();
    const shared: Record<string, unknown> = {};
    tracker.add(shared);
    expect(() => coerceToRecord(new Map([['a', shared]]), z.any(), passthrough, tracker)).toThrow(
      'Circular reference',
    );
  });

  it('detects circular values in Sets', () => {
    const tracker = new CircularTracker();
    const shared: Record<string, unknown> = {};
    tracker.add(shared);
    expect(() => coerceToRecord(new Set([shared]), z.any(), passthrough, tracker)).toThrow(
      'Circular reference',
    );
  });

  it('detects circular values in other objects', () => {
    const tracker = new CircularTracker();
    const shared: Record<string, unknown> = {};
    tracker.add(shared);
    const value = Object.create(null) as Record<string, unknown>;
    value.foo = shared;
    expect(() => coerceToRecord(value, z.any(), passthrough, tracker)).toThrow(
      'Circular reference',
    );
  });

  it('detects circular values on custom class instances', () => {
    class Custom {
      foo: Record<string, unknown>;
      constructor(val: Record<string, unknown>) {
        this.foo = val;
      }
    }
    const shared: Record<string, unknown> = {};
    const tracker = new CircularTracker();
    tracker.add(shared);
    const value = new Custom(shared);
    expect(() =>
      coerceToRecord(value as unknown as Record<string, unknown>, z.any(), passthrough, tracker),
    ).toThrow('Circular reference');
  });

  it('detects circular values while enumerating non-plain objects', () => {
    class WithProp {
      foo: Record<string, unknown>;
      constructor(val: Record<string, unknown>) {
        this.foo = val;
      }
    }
    const shared: Record<string, unknown> = {};
    const tracker = new CircularTracker();
    tracker.add(shared);
    const instance = new WithProp(shared);
    expect(() =>
      coerceToRecord(instance as unknown as Record<string, unknown>, z.any(), passthrough, tracker),
    ).toThrow('Circular reference');
  });

  it('throws when primitive cannot become a record', () => {
    expect(() => coerceToRecord(42, z.any(), passthrough)).toThrow(
      'Cannot convert primitive to record',
    );
  });

  it('enumerates non-plain objects into records', () => {
    const value = new Date('2024-01-01T00:00:00.000Z') as unknown as {
      foo: string;
    };
    value.foo = 'bar';
    const result = coerceToRecord(value, z.string(), (_key, v) => v);
    expect(result).toEqual({ foo: 'bar' });
  });
});

describe('coerceToString', () => {
  it('detects circular strings', () => {
    const tracker = new CircularTracker();
    const value: Record<string, unknown> = {};
    tracker.add(value);
    expect(() => coerceToString(value, tracker)).toThrow('Circular reference');
  });
});

describe('coerceToString fallback', () => {
  it('falls back to native String when value is not treated as plain object', () => {
    const weird = new WeakMap();
    weird.set({ id: 1 }, 'value');
    expect(coerceToString(weird)).toBe(String(weird));
  });
});

describe('coerceToTuple', () => {
  const items = [z.string(), z.number()];

  it('detects circular tuple inputs', () => {
    const tracker = new CircularTracker();
    const value: unknown[] = [];
    tracker.add(value);
    expect(() => coerceToTuple(value, items, (_i, v) => v, tracker)).toThrow('Circular reference');
  });

  it('fills undefined slots when string input is empty', () => {
    const result = coerceToTuple('', items, (_i, v) => v);
    expect(result).toEqual([undefined, undefined]);
  });

  it('fills undefined slots for null input', () => {
    const result = coerceToTuple(null, items, (_i, v) => v);
    expect(result).toEqual([undefined, undefined]);
  });

  it('coerces array-like objects with length', () => {
    const arrayLike = { 0: 'hello', length: 1 };
    const result = coerceToTuple(arrayLike, items, (_i, v) => v);
    expect(result).toEqual(['hello', undefined]);
  });

  it('coerces objects that only expose numeric keys', () => {
    const obj = { 1: 2 };
    const result = coerceToTuple(obj, items, (_i, v) => v);
    expect(result).toEqual([undefined, 2]);
  });

  it('rejects non-array inputs that cannot be coerced', () => {
    expect(() => coerceToTuple(42, items, (_i, v) => v)).toThrow(
      'Cannot convert non-array to tuple',
    );
  });
});

describe('coerceToUnion', () => {
  const stringSchema = z.string();
  const arraySchema = z.array(z.number());
  const booleanSchema = z.boolean();

  it('prefers array branch for array values', () => {
    const result = coerceToUnion(['1', '2'], [arraySchema, stringSchema], (index, value) =>
      index === 0 ? value.map(Number) : value,
    );
    expect(result).toEqual([1, 2]);
  });

  it('prefers array branch for CSV strings', () => {
    const result = coerceToUnion('1,2,3', [arraySchema, stringSchema], (index, value) =>
      index === 0 ? String(value).split(',').map(Number) : value,
    );
    expect(result).toEqual([1, 2, 3]);
  });

  it('prefers boolean branch for boolean-like strings', () => {
    const result = coerceToUnion('yes', [stringSchema, booleanSchema], (index, value) =>
      index === 1 ? true : value,
    );
    expect(result).toBe(true);
  });

  it('rethrows circular reference errors from first option', () => {
    expect(() =>
      coerceToUnion('value', [stringSchema], () => {
        throw new Error('Circular reference detected in union');
      }),
    ).toThrow('Circular reference detected');
  });

  it('returns later options when earlier ones fail validation', () => {
    const result = coerceToUnion('123', [z.literal('x'), z.number()], (index, value) => {
      if (index === 1) {
        return Number(value);
      }
      return value;
    });
    expect(result).toBe(123);
  });

  it('rethrows circular reference errors from subsequent options', () => {
    expect(() =>
      coerceToUnion('value', [z.object({ foo: z.string() }), z.number()], (index) => {
        if (index === 1) {
          throw new Error('Circular reference detected inside union option');
        }
        return {};
      }),
    ).toThrow('Circular reference detected');
  });

  it('keeps trying other options when array-first coercion throws', () => {
    const result = coerceToUnion([1, 2], [arraySchema, stringSchema], (index) => {
      if (index === 0) {
        throw new Error('boom');
      }
      return 'fallback';
    });
    expect(result).toBe('fallback');
  });

  it('keeps trying when CSV coercion throws', () => {
    const result = coerceToUnion('1,2', [arraySchema, stringSchema], (index) => {
      if (index === 0) {
        throw new Error('csv boom');
      }
      return 'fallback';
    });
    expect(result).toBe('fallback');
  });

  it('keeps trying when boolean string coercion throws', () => {
    const result = coerceToUnion('true', [booleanSchema, stringSchema], (index) => {
      if (index === 0) {
        throw new Error('bool boom');
      }
      return 'fallback';
    });
    expect(result).toBe('fallback');
  });
});
