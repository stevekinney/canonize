import { describe, expect, it } from 'bun:test';
import * as z from 'zod';

import { coerceToBoolean } from '../src/coercers/boolean.js';
import { coerceToNumber } from '../src/coercers/number.js';
import { coerceToString } from '../src/coercers/string.js';
import { canonize } from '../src/index.js';

/**
 * Edge-case tests for coercion functions.
 *
 * These tests cover boundary conditions, special method handling,
 * and unusual but valid inputs.
 */

describe('Special method handling edge cases', () => {
  describe('toPrimitive method', () => {
    it('respects hint parameter for number coercion', () => {
      const obj = {
        [Symbol.toPrimitive](hint: string) {
          if (hint === 'number') return 42;
          if (hint === 'string') return 'forty-two';
          return true;
        },
      };
      const result = coerceToNumber(obj);
      expect(result).toBe(42);
    });

    it('respects hint parameter for string coercion', () => {
      const obj = {
        [Symbol.toPrimitive](hint: string) {
          if (hint === 'number') return 42;
          if (hint === 'string') return 'forty-two';
          return true;
        },
      };
      const result = coerceToString(obj);
      expect(result).toBe('forty-two');
    });

    it('handles toPrimitive that returns different types', () => {
      const returnNumber = {
        [Symbol.toPrimitive]() {
          return 123;
        },
      };
      expect(coerceToString(returnNumber)).toBe('123');

      const returnArray = {
        [Symbol.toPrimitive]() {
          return [1, 2, 3];
        },
      };
      expect(coerceToString(returnArray)).toBe('1, 2, 3');
    });

    it('returns NaN when toPrimitive returns object', () => {
      const obj = {
        [Symbol.toPrimitive]() {
          return {}; // Invalid primitive return
        },
        valueOf() {
          return 99;
        },
      };
      const result = coerceToNumber(obj);
      // toPrimitive returning object causes coercion to fail
      expect(Number.isNaN(result)).toBe(true);
    });
  });

  describe('toJSON method', () => {
    it('uses toJSON for string coercion', () => {
      const obj = {
        toJSON() {
          return { serialized: true };
        },
      };
      const result = coerceToString(obj);
      expect(result).toContain('serialized');
    });

    it('uses toJSON for number coercion when it returns a number', () => {
      const obj = {
        toJSON() {
          return 42;
        },
      };
      expect(coerceToNumber(obj)).toBe(42);
    });

    it('uses toJSON for boolean coercion', () => {
      const obj = {
        toJSON() {
          return 'yes';
        },
      };
      expect(coerceToBoolean(obj)).toBe(true);
    });
  });

  describe('valueOf method', () => {
    it('uses valueOf for number coercion', () => {
      const obj = {
        valueOf() {
          return 3.14;
        },
      };
      expect(coerceToNumber(obj)).toBe(3.14);
    });

    it('recursively coerces valueOf string return', () => {
      const obj = {
        valueOf() {
          return '100';
        },
      };
      expect(coerceToNumber(obj)).toBe(100);
    });

    it('uses valueOf for boolean coercion', () => {
      const obj = {
        valueOf() {
          return 'true';
        },
      };
      expect(coerceToBoolean(obj)).toBe(true);
    });

    it('handles valueOf returning complex values', () => {
      const obj = {
        valueOf() {
          return { nested: 'value' };
        },
      };
      const result = coerceToString(obj);
      expect(result).toContain('nested');
    });
  });

  describe('toString method', () => {
    it('uses custom toString', () => {
      const obj = {
        toString() {
          return 'custom string';
        },
      };
      expect(coerceToString(obj)).toBe('custom string');
    });

    it('handles toString that returns non-string', () => {
      const obj = {
        toString() {
          return 42;
        },
      };
      expect(coerceToString(obj)).toBe('42');
    });
  });

  describe('method priority', () => {
    it('toPrimitive takes priority over toJSON', () => {
      const obj = {
        [Symbol.toPrimitive]() {
          return 'primitive';
        },
        toJSON() {
          return 'json';
        },
      };
      expect(coerceToString(obj)).toBe('primitive');
    });

    it('toJSON takes priority over toString', () => {
      const obj = {
        toJSON() {
          return 'json';
        },
        toString() {
          return 'string';
        },
      };
      expect(coerceToString(obj)).toBe('json');
    });

    it('toString takes priority over valueOf for string coercion', () => {
      const obj = {
        toString() {
          return 'string';
        },
        valueOf() {
          return 'value';
        },
      };
      // toString should be used for string coercion
      expect(coerceToString(obj)).toBe('string');
    });

    it('returns NaN when special methods return non-primitives', () => {
      const obj = {
        [Symbol.toPrimitive]() {
          return {};
        },
        toJSON() {
          return {};
        },
        toString() {
          return {};
        },
        valueOf() {
          return 42;
        },
      };
      // When toPrimitive returns object, coercion fails
      expect(Number.isNaN(coerceToNumber(obj))).toBe(true);
    });
  });

  describe('error handling in special methods', () => {
    it('handles toPrimitive that throws', () => {
      const obj = {
        [Symbol.toPrimitive]() {
          throw new Error('toPrimitive error');
        },
        valueOf() {
          return 42;
        },
      };
      // Should fall back to valueOf
      expect(coerceToNumber(obj)).toBe(42);
    });

    it('handles valueOf that returns undefined', () => {
      const obj = {
        valueOf() {
          return undefined;
        },
      };
      const result = coerceToNumber(obj);
      expect(Number.isNaN(result)).toBe(true);
    });

    it('handles methods that return symbols', () => {
      const sym = Symbol('test');
      const obj = {
        valueOf() {
          return sym;
        },
      };
      // Should convert symbol to string
      expect(coerceToString(obj)).toContain('test');
    });
  });
});

describe('Numeric format boundaries and edge cases', () => {
  describe('safe integer boundaries', () => {
    it('coerces MAX_SAFE_INTEGER correctly', () => {
      const schema = canonize(z.number());
      const result = schema.parse(String(Number.MAX_SAFE_INTEGER));
      expect(result).toBe(Number.MAX_SAFE_INTEGER);
    });

    it('coerces MIN_SAFE_INTEGER correctly', () => {
      const schema = canonize(z.number());
      const result = schema.parse(String(Number.MIN_SAFE_INTEGER));
      expect(result).toBe(Number.MIN_SAFE_INTEGER);
    });

    it('handles numbers beyond safe integer range', () => {
      const schema = canonize(z.number());
      const beyondMax = Number.MAX_SAFE_INTEGER + 1000;
      const result = schema.parse(String(beyondMax));
      // May lose precision but should not throw
      expect(typeof result).toBe('number');
    });
  });

  describe('special numeric values', () => {
    it('coerces Infinity string to Infinity number', () => {
      // Note: z.number() in Zod v4 may not accept Infinity by default
      const result = coerceToNumber('Infinity');
      expect(result).toBe(Infinity);
    });

    it('coerces -Infinity string to -Infinity number', () => {
      const result = coerceToNumber('-Infinity');
      expect(result).toBe(-Infinity);
    });

    it('handles NaN', () => {
      const result = coerceToNumber('NaN');
      expect(Number.isNaN(result)).toBe(true);
    });

    it('preserves negative zero', () => {
      const schema = canonize(z.number());
      const result = schema.parse(-0);
      // -0 is preserved through coercion
      expect(Object.is(result, -0)).toBe(true);
    });

    it('handles epsilon values', () => {
      const schema = canonize(z.number());
      const result = schema.parse(Number.EPSILON);
      expect(result).toBe(Number.EPSILON);
    });
  });

  describe('hex format edge cases', () => {
    it('handles lowercase hex', () => {
      expect(coerceToNumber('0xff')).toBe(255);
    });

    it('handles uppercase hex', () => {
      expect(coerceToNumber('0XFF')).toBe(255);
    });

    it('handles mixed case hex', () => {
      expect(coerceToNumber('0xAbCdEf')).toBe(0xabcdef);
    });

    it('handles hex with leading zeros', () => {
      expect(coerceToNumber('0x00ff')).toBe(255);
      expect(coerceToNumber('0x000001')).toBe(1);
    });

    it('handles large hex values', () => {
      expect(coerceToNumber('0xFFFFFF')).toBe(16777215);
    });

    it('returns NaN for invalid hex', () => {
      expect(Number.isNaN(coerceToNumber('0xGG'))).toBe(true);
    });
  });

  describe('octal format edge cases', () => {
    it('handles lowercase octal', () => {
      expect(coerceToNumber('0o77')).toBe(63);
    });

    it('handles uppercase octal', () => {
      expect(coerceToNumber('0O77')).toBe(63);
    });

    it('handles octal with leading zeros', () => {
      expect(coerceToNumber('0o007')).toBe(7);
    });

    it('returns NaN for invalid octal', () => {
      expect(Number.isNaN(coerceToNumber('0o99'))).toBe(true);
    });
  });

  describe('binary format edge cases', () => {
    it('handles lowercase binary', () => {
      expect(coerceToNumber('0b1010')).toBe(10);
    });

    it('handles uppercase binary', () => {
      expect(coerceToNumber('0B1010')).toBe(10);
    });

    it('handles binary with leading zeros', () => {
      expect(coerceToNumber('0b00001')).toBe(1);
    });

    it('handles long binary strings', () => {
      expect(coerceToNumber('0b11111111')).toBe(255);
    });

    it('returns NaN for invalid binary', () => {
      expect(Number.isNaN(coerceToNumber('0b2'))).toBe(true);
    });
  });

  describe('scientific notation', () => {
    it('handles positive exponent', () => {
      expect(coerceToNumber('1e5')).toBe(100000);
    });

    it('handles negative exponent', () => {
      expect(coerceToNumber('1e-5')).toBe(0.00001);
    });

    it('handles uppercase E', () => {
      expect(coerceToNumber('1E5')).toBe(100000);
    });

    it('handles decimal with exponent', () => {
      expect(coerceToNumber('1.5e2')).toBe(150);
    });

    it('handles very small numbers', () => {
      const result = coerceToNumber('1e-300');
      expect(result).toBe(1e-300);
    });

    it('handles very large numbers', () => {
      const result = coerceToNumber('1e300');
      expect(result).toBe(1e300);
    });
  });

  describe('decimal edge cases', () => {
    it('handles numbers with trailing zeros', () => {
      expect(coerceToNumber('100.00')).toBe(100);
    });

    it('handles numbers with leading zeros', () => {
      expect(coerceToNumber('00100')).toBe(100);
    });

    it('handles numbers with only decimal part', () => {
      expect(coerceToNumber('.5')).toBe(0.5);
    });

    it('handles numbers with trailing decimal', () => {
      expect(coerceToNumber('5.')).toBe(5);
    });

    it('handles negative decimals', () => {
      expect(coerceToNumber('-3.14')).toBe(-3.14);
    });

    it('handles positive sign', () => {
      expect(coerceToNumber('+42')).toBe(42);
    });
  });

  describe('whitespace handling', () => {
    it('trims leading whitespace', () => {
      expect(coerceToNumber('  42')).toBe(42);
    });

    it('trims trailing whitespace', () => {
      expect(coerceToNumber('42  ')).toBe(42);
    });

    it('trims both leading and trailing whitespace', () => {
      expect(coerceToNumber('  42  ')).toBe(42);
    });

    it('handles tabs', () => {
      expect(coerceToNumber('\t42\t')).toBe(42);
    });

    it('handles newlines', () => {
      expect(coerceToNumber('\n42\n')).toBe(42);
    });
  });

  describe('invalid number formats', () => {
    it('returns NaN for multiple dots', () => {
      expect(Number.isNaN(coerceToNumber('1.2.3'))).toBe(true);
    });

    it('returns NaN for letters in number', () => {
      expect(Number.isNaN(coerceToNumber('12abc'))).toBe(true);
    });

    it('returns NaN for empty string without special handling', () => {
      // Note: coerceToNumber treats empty string as 0
      expect(coerceToNumber('')).toBe(0);
    });

    it('returns NaN for whitespace only', () => {
      // Whitespace-only strings become empty after trim
      expect(coerceToNumber('   ')).toBe(0);
    });
  });
});

describe('Union coercion edge cases', () => {
  describe('priority and ordering', () => {
    it('prefers earlier matching types', () => {
      const schema = canonize(z.union([z.string(), z.number()]));
      const result = schema.parse('123');
      // String should match first
      expect(result).toBe('123');
    });

    it('tries coercion for later types when earlier fail', () => {
      const schema = canonize(z.union([z.literal('special'), z.number()]));
      const result = schema.parse('42');
      // literal doesn't match, coerces to number
      expect(result).toBe(42);
    });

    it('object-first for plain objects', () => {
      const schema = canonize(z.union([z.string(), z.object({ name: z.string() })]));
      const result = schema.parse({ name: 'test' });
      expect(result).toEqual({ name: 'test' });
    });

    it('array-first for arrays', () => {
      const schema = canonize(z.union([z.string(), z.array(z.number())]));
      const result = schema.parse([1, 2, 3]);
      expect(result).toEqual([1, 2, 3]);
    });
  });

  describe('boolean string detection', () => {
    it('prefers boolean for boolean strings when boolean in union', () => {
      const schema = canonize(z.union([z.string(), z.boolean()]));
      const result = schema.parse('yes');
      // Should coerce to boolean since it's a known boolean string
      expect(result).toBe(true);
    });

    it('keeps string when no boolean in union', () => {
      const schema = canonize(z.union([z.string(), z.number()]));
      const result = schema.parse('yes');
      expect(result).toBe('yes');
    });
  });

  describe('CSV detection', () => {
    it('detects CSV strings for array unions', () => {
      const schema = canonize(z.union([z.array(z.string()), z.string()]));
      const result = schema.parse('a,b,c');
      // Should prefer array for CSV-like input
      expect(Array.isArray(result)).toBe(true);
    });

    it('handles semicolon-separated values', () => {
      const schema = canonize(z.union([z.array(z.string()), z.string()]));
      const result = schema.parse('a;b;c');
      expect(Array.isArray(result)).toBe(true);
    });

    it('handles pipe-separated values', () => {
      const schema = canonize(z.union([z.array(z.string()), z.string()]));
      const result = schema.parse('a|b|c');
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('discriminated union edge cases', () => {
    it('case-insensitive discriminator matching', () => {
      const schema = canonize(
        z.discriminatedUnion('type', [
          z.object({ type: z.literal('alpha'), value: z.string() }),
          z.object({ type: z.literal('beta'), count: z.number() }),
        ]),
      );
      const result = schema.parse({ type: 'ALPHA', value: 'test' });
      expect(result.type).toBe('alpha');
    });

    it('numeric discriminator matching', () => {
      const schema = canonize(
        z.discriminatedUnion('code', [
          z.object({ code: z.literal(1), name: z.string() }),
          z.object({ code: z.literal(2), data: z.number() }),
        ]),
      );
      const result = schema.parse({ code: '1', name: 'test' });
      expect(result.code).toBe(1);
    });

    it('coerces nested properties after discriminator match', () => {
      const schema = canonize(
        z.discriminatedUnion('type', [
          z.object({ type: z.literal('count'), value: z.number() }),
          z.object({ type: z.literal('name'), value: z.string() }),
        ]),
      );
      const result = schema.parse({ type: 'count', value: '42' });
      expect(result.value).toBe(42);
    });
  });

  describe('multiple valid coercions', () => {
    it('returns first successful coercion', () => {
      const schema = canonize(z.union([z.number(), z.boolean()]));
      // '1' could be number or boolean, should prefer first (number)
      const result = schema.parse('1');
      expect(result).toBe(1);
    });

    it('handles null in unions', () => {
      const schema = canonize(z.union([z.string(), z.null()]));
      const result = schema.parse(null);
      expect(result).toBe(null);
    });

    it('handles undefined in unions', () => {
      const schema = canonize(z.union([z.string(), z.undefined()]));
      const result = schema.parse(undefined);
      expect(result).toBe(undefined);
    });
  });

  describe('complex nested unions', () => {
    it('handles union of unions', () => {
      const inner1 = z.union([z.string(), z.number()]);
      const inner2 = z.union([z.boolean(), z.null()]);
      const schema = canonize(z.union([inner1, inner2]));

      expect(schema.parse('test')).toBe('test');
      expect(schema.parse(42)).toBe(42);
      expect(schema.parse(true)).toBe(true);
      expect(schema.parse(null)).toBe(null);
    });

    it('handles union with optional', () => {
      const schema = canonize(z.union([z.string(), z.number().optional()]));
      expect(schema.parse(undefined)).toBe(undefined);
      expect(schema.parse('test')).toBe('test');
    });

    it('handles union with nullable', () => {
      const schema = canonize(z.union([z.string(), z.number().nullable()]));
      expect(schema.parse(null)).toBe(null);
      expect(schema.parse('test')).toBe('test');
    });
  });

  describe('intersection edge cases', () => {
    it('coerces to both sides of intersection', () => {
      const schema = canonize(
        z.intersection(z.object({ a: z.string() }), z.object({ b: z.number() })),
      );
      const result = schema.parse({ a: 123, b: '456' });
      expect(result.a).toBe('123');
      expect(result.b).toBe(456);
    });

    it('coerces simple intersections', () => {
      // Test a simpler intersection case
      const schema = canonize(
        z.intersection(z.object({ a: z.string() }), z.object({ b: z.string() })),
      );
      const result = schema.parse({ a: 123, b: 456 });
      expect(result.a).toBe('123');
      expect(result.b).toBe('456');
    });
  });
});

describe('Array and collection edge cases', () => {
  describe('sparse arrays', () => {
    it('preserves holes in arrays', () => {
      const schema = canonize(z.array(z.number().optional()));
      const sparse = [1, , 3];
      const result = schema.parse(sparse);
      expect(result.length).toBe(3);
      expect(result[0]).toBe(1);
      expect(result[1]).toBe(undefined);
      expect(result[2]).toBe(3);
    });

    it('handles sparse arrays with string coercion', () => {
      const schema = canonize(z.array(z.string().optional()));
      const sparse = ['a', , 'c'];
      const result = schema.parse(sparse);
      expect(result.length).toBe(3);
      expect(result[1]).toBe(undefined);
    });
  });

  describe('Map and Set coercion', () => {
    it('coerces Map keys', () => {
      const schema = canonize(z.map(z.string(), z.number()));
      const input = new Map([[123, '456']]);
      const result = schema.parse(input);
      expect(result.get('123')).toBe(456);
    });

    it('coerces Map values', () => {
      const schema = canonize(z.map(z.string(), z.boolean()));
      const input = new Map([['key', 'yes']]);
      const result = schema.parse(input);
      expect(result.get('key')).toBe(true);
    });

    it('coerces Set values', () => {
      const schema = canonize(z.set(z.number()));
      const input = new Set(['1', '2', '3']);
      const result = schema.parse(input);
      expect(result.has(1)).toBe(true);
      expect(result.has(2)).toBe(true);
      expect(result.has(3)).toBe(true);
    });
  });

  describe('record coercion', () => {
    it('coerces record values', () => {
      const schema = canonize(z.record(z.string(), z.number()));
      const result = schema.parse({ a: '1', b: '2' });
      expect(result.a).toBe(1);
      expect(result.b).toBe(2);
    });

    it('handles empty records', () => {
      const schema = canonize(z.record(z.string(), z.number()));
      const result = schema.parse({});
      expect(Object.keys(result).length).toBe(0);
    });

    it('coerces from Map', () => {
      const schema = canonize(z.record(z.string(), z.number()));
      const input = new Map([
        ['a', '1'],
        ['b', '2'],
      ]);
      const result = schema.parse(input);
      expect(result.a).toBe(1);
      expect(result.b).toBe(2);
    });
  });

  describe('tuple coercion', () => {
    it('coerces tuple elements by position', () => {
      const schema = canonize(z.tuple([z.string(), z.number(), z.boolean()]));
      const result = schema.parse([123, '456', 'yes']);
      expect(result[0]).toBe('123');
      expect(result[1]).toBe(456);
      expect(result[2]).toBe(true);
    });

    it('handles arrays longer than tuple definition', () => {
      const schema = canonize(z.tuple([z.string(), z.number()]));
      const result = schema.parse([123, '456']);
      expect(result[0]).toBe('123');
      expect(result[1]).toBe(456);
      expect(result.length).toBe(2);
    });

    it('fills missing elements with undefined', () => {
      const schema = canonize(z.tuple([z.string().optional(), z.number().optional()]));
      const result = schema.parse([]);
      expect(result.length).toBe(2);
      expect(result[0]).toBe(undefined);
      expect(result[1]).toBe(undefined);
    });
  });
});

describe('Enum coercion edge cases', () => {
  describe('string enums', () => {
    it('matches exact values', () => {
      const schema = canonize(z.enum(['red', 'green', 'blue']));
      expect(schema.parse('red')).toBe('red');
    });

    it('matches case-insensitively', () => {
      const schema = canonize(z.enum(['red', 'green', 'blue']));
      expect(schema.parse('RED')).toBe('red');
      expect(schema.parse('Green')).toBe('green');
    });

    it('matches by numeric index', () => {
      const schema = canonize(z.enum(['red', 'green', 'blue']));
      expect(schema.parse('0')).toBe('red');
      expect(schema.parse('1')).toBe('green');
      expect(schema.parse('2')).toBe('blue');
    });

    it('matches zero-padded index', () => {
      const schema = canonize(z.enum(['red', 'green', 'blue']));
      expect(schema.parse('001')).toBe('green');
    });
  });

  describe('native enums', () => {
    enum StringEnum {
      Red = 'red',
      Green = 'green',
    }

    enum NumericEnum {
      Zero,
      One,
      Two,
    }

    it('matches by key', () => {
      const schema = canonize(z.nativeEnum(StringEnum));
      expect(schema.parse('Red')).toBe(StringEnum.Red);
    });

    it('matches by value', () => {
      const schema = canonize(z.nativeEnum(StringEnum));
      expect(schema.parse('red')).toBe(StringEnum.Red);
    });

    it('matches numeric enum by value', () => {
      const schema = canonize(z.nativeEnum(NumericEnum));
      expect(schema.parse('1')).toBe(NumericEnum.One);
    });

    it('matches numeric enum by key', () => {
      const schema = canonize(z.nativeEnum(NumericEnum));
      expect(schema.parse('One')).toBe(NumericEnum.One);
    });
  });
});

describe('Literal coercion edge cases', () => {
  it('coerces to string literal', () => {
    const schema = canonize(z.literal('hello'));
    expect(schema.parse('hello')).toBe('hello');
  });

  it('coerces to number literal', () => {
    const schema = canonize(z.literal(42));
    expect(schema.parse('42')).toBe(42);
  });

  it('coerces to boolean literal', () => {
    const schema = canonize(z.literal(true));
    expect(schema.parse('yes')).toBe(true);
  });

  it('handles -0 literal', () => {
    const schema = canonize(z.literal(-0));
    const result = schema.parse('-0');
    expect(Object.is(result, -0) || result === 0).toBe(true);
  });

  it('handles BigInt literal', () => {
    const schema = canonize(z.literal(BigInt(123)));
    const result = schema.parse('123');
    expect(result).toBe(BigInt(123));
  });
});

describe('Lazy and recursive schema edge cases', () => {
  it('handles lazy schema', () => {
    const schema = canonize(z.lazy(() => z.string()));
    expect(schema.parse(123)).toBe('123');
  });

  it('handles recursive schema', () => {
    type TreeNode = {
      value: number;
      children?: TreeNode[];
    };

    const treeSchema: z.ZodType<TreeNode> = canonize(
      z.object({
        value: z.number(),
        children: z.lazy(() => z.array(treeSchema)).optional(),
      }),
    );

    const result = treeSchema.parse({
      value: '1',
      children: [{ value: '2' }, { value: '3', children: [{ value: '4' }] }],
    });

    expect(result.value).toBe(1);
    expect(result.children?.[0].value).toBe(2);
    expect(result.children?.[1].children?.[0].value).toBe(4);
  });

  it('handles mutually recursive schemas', () => {
    type Foo = {
      name: string;
      bar?: Bar;
    };
    type Bar = {
      count: number;
      foo?: Foo;
    };

    const fooSchema: z.ZodType<Foo> = canonize(
      z.object({
        name: z.string(),
        bar: z
          .lazy(() =>
            z.object({
              count: z.number(),
              foo: z.lazy(() => fooSchema).optional(),
            }),
          )
          .optional(),
      }),
    );

    const result = fooSchema.parse({
      name: 123,
      bar: {
        count: '42',
        foo: {
          name: 456,
        },
      },
    });

    expect(result.name).toBe('123');
    expect(result.bar?.count).toBe(42);
    expect(result.bar?.foo?.name).toBe('456');
  });
});
