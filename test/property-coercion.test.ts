import { describe, expect, it } from 'bun:test';
import * as fc from 'fast-check';
import * as z from 'zod';

import { coerceToBoolean } from '../src/coercers/boolean.js';
import { coerceToNumber } from '../src/coercers/number.js';
import { coerceToString } from '../src/coercers/string.js';
import { canonize } from '../src/index.js';

/**
 * Property-based tests for coercion functions.
 *
 * These tests verify invariants that should hold for ANY input,
 * helping discover edge cases that example-based tests might miss.
 */

describe('Property-based coercion tests', () => {
  describe('string coercion invariants', () => {
    it('never throws for primitive inputs', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.string(),
            fc.integer(),
            fc.float(),
            fc.boolean(),
            fc.constant(null),
            fc.constant(undefined),
          ),
          (input) => {
            // Should not throw
            const result = coerceToString(input);
            expect(typeof result).toBe('string');
          },
        ),
        { numRuns: 500 },
      );
    });

    it('produces strings that can be parsed by canonize(z.string())', () => {
      const schema = canonize(z.string());
      fc.assert(
        fc.property(
          fc.oneof(
            fc.string(),
            fc.integer(),
            fc.float({ noNaN: true, noDefaultInfinity: true }),
            fc.boolean(),
          ),
          (input) => {
            const result = schema.safeParse(input);
            expect(result.success).toBe(true);
            if (result.success) {
              expect(typeof result.data).toBe('string');
            }
          },
        ),
        { numRuns: 500 },
      );
    });

    it('idempotent for already-string values', () => {
      fc.assert(
        fc.property(fc.string(), (input) => {
          const result = coerceToString(input);
          expect(result).toBe(input);
        }),
        { numRuns: 500 },
      );
    });

    it('converts arrays to comma-separated strings', () => {
      fc.assert(
        fc.property(
          fc.array(fc.string({ minLength: 1, maxLength: 10 }), { maxLength: 5 }),
          (input) => {
            const result = coerceToString(input);
            // Result should contain all non-empty array elements
            for (const item of input) {
              if (item.trim()) {
                expect(result).toContain(item);
              }
            }
          },
        ),
        { numRuns: 300 },
      );
    });
  });

  describe('number coercion invariants', () => {
    it('produces valid numbers for numeric-like inputs', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.integer(),
            fc.float({ noNaN: true }),
            fc.integer().map((n) => String(n)),
            fc.float({ noNaN: true, noDefaultInfinity: true }).map((n) => String(n)),
          ),
          (input) => {
            const result = coerceToNumber(input);
            expect(typeof result).toBe('number');
            // If input was a finite number or numeric string, result should be finite
            if (typeof input === 'number' && Number.isFinite(input)) {
              expect(Number.isFinite(result)).toBe(true);
            }
          },
        ),
        { numRuns: 500 },
      );
    });

    it('preserves integer values', () => {
      fc.assert(
        fc.property(fc.integer({ min: -1e15, max: 1e15 }), (input) => {
          const result = coerceToNumber(input);
          expect(result).toBe(input);
        }),
        { numRuns: 500 },
      );
    });

    it('parses integer strings correctly', () => {
      fc.assert(
        fc.property(fc.integer({ min: -1e12, max: 1e12 }), (num) => {
          const result = coerceToNumber(String(num));
          expect(result).toBe(num);
        }),
        { numRuns: 500 },
      );
    });

    it('handles hex strings correctly', () => {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 0xffffff }), (num) => {
          const hexString = `0x${num.toString(16)}`;
          const result = coerceToNumber(hexString);
          expect(result).toBe(num);
        }),
        { numRuns: 300 },
      );
    });

    it('handles octal strings correctly', () => {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 0o777777 }), (num) => {
          const octalString = `0o${num.toString(8)}`;
          const result = coerceToNumber(octalString);
          expect(result).toBe(num);
        }),
        { numRuns: 300 },
      );
    });

    it('handles binary strings correctly', () => {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 0b11111111111111111111 }), (num) => {
          const binaryString = `0b${num.toString(2)}`;
          const result = coerceToNumber(binaryString);
          expect(result).toBe(num);
        }),
        { numRuns: 300 },
      );
    });

    it('first array element is used for coercion', () => {
      fc.assert(
        fc.property(
          fc.array(fc.integer({ min: -1000, max: 1000 }), { minLength: 1, maxLength: 5 }),
          (input) => {
            const result = coerceToNumber(input);
            expect(result).toBe(input[0]);
          },
        ),
        { numRuns: 300 },
      );
    });
  });

  describe('boolean coercion invariants', () => {
    it('returns boolean for boolean inputs', () => {
      fc.assert(
        fc.property(fc.boolean(), (input) => {
          const result = coerceToBoolean(input);
          expect(result).toBe(input);
        }),
        { numRuns: 100 },
      );
    });

    it('non-zero non-NaN numbers are truthy', () => {
      fc.assert(
        fc.property(
          fc.float({ noNaN: true, noDefaultInfinity: true }).filter((n) => n !== 0),
          (input) => {
            const result = coerceToBoolean(input);
            expect(result).toBe(true);
          },
        ),
        { numRuns: 300 },
      );
    });

    it('zero and NaN are falsy', () => {
      expect(coerceToBoolean(0)).toBe(false);
      expect(coerceToBoolean(-0)).toBe(false);
      expect(coerceToBoolean(NaN)).toBe(false);
    });

    it('empty arrays are falsy, non-empty are truthy', () => {
      fc.assert(
        fc.property(fc.array(fc.integer(), { minLength: 2, maxLength: 10 }), (input) => {
          const result = coerceToBoolean(input);
          expect(result).toBe(true);
        }),
        { numRuns: 200 },
      );
      expect(coerceToBoolean([])).toBe(false);
    });

    it('single-element arrays recurse', () => {
      fc.assert(
        fc.property(fc.boolean(), (boolValue) => {
          const result = coerceToBoolean([boolValue]);
          expect(result).toBe(boolValue);
        }),
        { numRuns: 100 },
      );
    });
  });

  describe('date coercion invariants', () => {
    it('timestamps produce valid dates', () => {
      const schema = canonize(z.date());
      fc.assert(
        fc.property(
          // Unix timestamps in reasonable range (1970-2100)
          fc.integer({ min: 0, max: 4102444800 }),
          (timestamp) => {
            const result = schema.safeParse(timestamp);
            expect(result.success).toBe(true);
            if (result.success) {
              expect(result.data instanceof Date).toBe(true);
              expect(Number.isNaN(result.data.getTime())).toBe(false);
            }
          },
        ),
        { numRuns: 500 },
      );
    });

    it('Date objects pass through', () => {
      const schema = canonize(z.date());
      fc.assert(
        fc.property(
          fc
            .date({ min: new Date(0), max: new Date('2100-01-01') })
            .filter((d) => !Number.isNaN(d.getTime())),
          (input) => {
            const result = schema.safeParse(input);
            expect(result.success).toBe(true);
            if (result.success) {
              expect(result.data.getTime()).toBe(input.getTime());
            }
          },
        ),
        { numRuns: 300 },
      );
    });

    it('ISO strings produce valid dates', () => {
      const schema = canonize(z.date());
      fc.assert(
        fc.property(
          fc
            .date({ min: new Date('1970-01-01'), max: new Date('2100-01-01') })
            .filter((d) => !Number.isNaN(d.getTime()))
            .map((d) => d.toISOString()),
          (isoString) => {
            const result = schema.safeParse(isoString);
            expect(result.success).toBe(true);
            if (result.success) {
              expect(result.data instanceof Date).toBe(true);
            }
          },
        ),
        { numRuns: 300 },
      );
    });
  });

  describe('array coercion invariants', () => {
    it('arrays pass through with element coercion', () => {
      const schema = canonize(z.array(z.number()));
      fc.assert(
        fc.property(fc.array(fc.integer({ min: -1000, max: 1000 }), { maxLength: 20 }), (input) => {
          const result = schema.safeParse(input);
          expect(result.success).toBe(true);
          if (result.success) {
            expect(result.data).toEqual(input);
          }
        }),
        { numRuns: 300 },
      );
    });

    it('string arrays coerce from numeric arrays', () => {
      const schema = canonize(z.array(z.string()));
      fc.assert(
        fc.property(fc.array(fc.integer({ min: -1000, max: 1000 }), { maxLength: 10 }), (input) => {
          const result = schema.safeParse(input);
          expect(result.success).toBe(true);
          if (result.success) {
            expect(result.data.length).toBe(input.length);
            result.data.forEach((item, i) => {
              expect(item).toBe(String(input[i]));
            });
          }
        }),
        { numRuns: 300 },
      );
    });

    it('Sets are converted to arrays', () => {
      const schema = canonize(z.array(z.number()));
      fc.assert(
        fc.property(
          fc.uniqueArray(fc.integer({ min: -1000, max: 1000 }), { maxLength: 20 }),
          (input) => {
            const set = new Set(input);
            const result = schema.safeParse(set);
            expect(result.success).toBe(true);
            if (result.success) {
              expect(result.data.length).toBe(set.size);
              for (const item of result.data) {
                expect(set.has(item)).toBe(true);
              }
            }
          },
        ),
        { numRuns: 300 },
      );
    });
  });

  describe('object coercion invariants', () => {
    it('objects pass through with property coercion', () => {
      const schema = canonize(
        z.object({
          a: z.string(),
          b: z.number(),
        }),
      );
      fc.assert(
        fc.property(
          fc.dictionary(
            // Avoid keys that would override our required properties
            fc.string({ minLength: 1, maxLength: 10 }).filter((s) => s !== 'a' && s !== 'b'),
            fc.integer(),
            { minKeys: 0, maxKeys: 5 },
          ),
          (extra) => {
            const input = { a: 'test', b: 42, ...extra };
            const result = schema.safeParse(input);
            expect(result.success).toBe(true);
            if (result.success) {
              expect(result.data.a).toBe('test');
              expect(result.data.b).toBe(42);
            }
          },
        ),
        { numRuns: 300 },
      );
    });

    it('JSON strings are parsed into objects', () => {
      const schema = canonize(
        z.object({
          name: z.string(),
          value: z.number(),
        }),
      );
      fc.assert(
        fc.property(
          fc.dictionary(
            // Avoid keys that could conflict with object properties or cause issues
            fc
              .string({ minLength: 1, maxLength: 10 })
              .filter(
                (s) =>
                  !['name', 'value', '__proto__', 'constructor', 'valueOf', 'toString'].includes(s),
              ),
            fc.integer(),
            { minKeys: 0, maxKeys: 3 },
          ),
          (extra) => {
            const obj = { name: 'test', value: 123, ...extra };
            const jsonString = JSON.stringify(obj);
            const result = schema.safeParse(jsonString);
            expect(result.success).toBe(true);
            if (result.success) {
              expect(result.data.name).toBe('test');
              expect(result.data.value).toBe(123);
            }
          },
        ),
        { numRuns: 300 },
      );
    });
  });

  describe('enum coercion invariants', () => {
    const colors = ['red', 'green', 'blue'] as const;

    it('exact values pass through', () => {
      const schema = canonize(z.enum(colors));
      fc.assert(
        fc.property(fc.constantFrom(...colors), (input) => {
          const result = schema.safeParse(input);
          expect(result.success).toBe(true);
          if (result.success) {
            expect(result.data).toBe(input);
          }
        }),
        { numRuns: 100 },
      );
    });

    it('case-insensitive matching works', () => {
      const schema = canonize(z.enum(colors));
      fc.assert(
        fc.property(fc.constantFrom(...colors), (input) => {
          const upperCase = input.toUpperCase();
          const result = schema.safeParse(upperCase);
          expect(result.success).toBe(true);
          if (result.success) {
            expect(result.data).toBe(input);
          }
        }),
        { numRuns: 100 },
      );
    });

    it('numeric index coercion works', () => {
      const schema = canonize(z.enum(colors));
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 2 }), (index) => {
          const result = schema.safeParse(String(index));
          expect(result.success).toBe(true);
          if (result.success) {
            expect(result.data).toBe(colors[index]);
          }
        }),
        { numRuns: 100 },
      );
    });
  });

  describe('union coercion invariants', () => {
    it('string | number union accepts both types', () => {
      const schema = canonize(z.union([z.string(), z.number()]));
      fc.assert(
        fc.property(fc.oneof(fc.string(), fc.integer({ min: -10000, max: 10000 })), (input) => {
          const result = schema.safeParse(input);
          expect(result.success).toBe(true);
        }),
        { numRuns: 500 },
      );
    });

    it('literal | string union handles literals first', () => {
      const schema = canonize(z.union([z.literal('special'), z.string()]));
      fc.assert(
        fc.property(fc.string(), (input) => {
          const result = schema.safeParse(input);
          expect(result.success).toBe(true);
        }),
        { numRuns: 300 },
      );
    });
  });

  describe('record coercion invariants', () => {
    it('records coerce values', () => {
      const schema = canonize(z.record(z.string(), z.number()));
      fc.assert(
        fc.property(
          fc.dictionary(
            // Avoid prototype-related keys that could cause issues
            fc
              .string({ minLength: 1, maxLength: 10 })
              .filter((s) => !['__proto__', 'constructor', 'prototype'].includes(s)),
            fc.integer({ min: -1000, max: 1000 }),
            { minKeys: 0, maxKeys: 10 },
          ),
          (input) => {
            const result = schema.safeParse(input);
            expect(result.success).toBe(true);
            if (result.success) {
              expect(Object.keys(result.data).length).toBe(Object.keys(input).length);
            }
          },
        ),
        { numRuns: 300 },
      );
    });
  });

  describe('tuple coercion invariants', () => {
    it('tuples coerce elements by position', () => {
      const schema = canonize(z.tuple([z.string(), z.number(), z.boolean()]));
      fc.assert(
        fc.property(
          fc.tuple(fc.string(), fc.integer({ min: -1000, max: 1000 }), fc.boolean()),
          (input) => {
            const result = schema.safeParse(input);
            expect(result.success).toBe(true);
            if (result.success) {
              expect(result.data[0]).toBe(input[0]);
              expect(result.data[1]).toBe(input[1]);
              expect(result.data[2]).toBe(input[2]);
            }
          },
        ),
        { numRuns: 300 },
      );
    });

    it('tuples coerce string numbers to numbers', () => {
      const schema = canonize(z.tuple([z.string(), z.number()]));
      fc.assert(
        fc.property(fc.integer({ min: -1000, max: 1000 }), (num) => {
          const result = schema.safeParse(['test', String(num)]);
          expect(result.success).toBe(true);
          if (result.success) {
            expect(result.data[0]).toBe('test');
            expect(result.data[1]).toBe(num);
          }
        }),
        { numRuns: 300 },
      );
    });
  });

  describe('nullable/optional coercion invariants', () => {
    it('nullable strings accept null and empty string', () => {
      const schema = canonize(z.string().nullable());
      fc.assert(
        fc.property(fc.oneof(fc.string(), fc.constant(null), fc.constant('')), (input) => {
          const result = schema.safeParse(input);
          expect(result.success).toBe(true);
        }),
        { numRuns: 300 },
      );
    });

    it('optional numbers accept undefined', () => {
      const schema = canonize(z.number().optional());
      fc.assert(
        fc.property(
          fc.oneof(fc.integer({ min: -10000, max: 10000 }), fc.constant(undefined)),
          (input) => {
            const result = schema.safeParse(input);
            expect(result.success).toBe(true);
          },
        ),
        { numRuns: 300 },
      );
    });
  });

  describe('edge case fuzz testing', () => {
    it('never crashes on arbitrary JSON values', () => {
      const schema = canonize(z.string());
      fc.assert(
        fc.property(fc.jsonValue(), (input) => {
          // Should not throw
          const result = schema.safeParse(input);
          // Result can be success or failure, but should not crash
          expect(typeof result.success).toBe('boolean');
        }),
        { numRuns: 1000 },
      );
    });

    it('handles deeply nested structures', () => {
      const schema = canonize(z.string());
      fc.assert(
        fc.property(
          fc.letrec((tie) => ({
            tree: fc.oneof(
              { depthIdentifier: 'tree', maxDepth: 5 },
              fc.string(),
              fc.integer(),
              fc.array(tie('tree'), { maxLength: 3 }),
            ),
          })).tree,
          (input) => {
            // Should not throw even with deeply nested input
            const result = schema.safeParse(input);
            expect(typeof result.success).toBe('boolean');
          },
        ),
        { numRuns: 500 },
      );
    });

    it('special numeric values are handled consistently', () => {
      const schema = canonize(z.number());
      // Note: Infinity values may not be valid for z.number() by default
      const specialValues = [
        Number.MAX_VALUE,
        Number.MIN_VALUE,
        Number.MAX_SAFE_INTEGER,
        Number.MIN_SAFE_INTEGER,
        Number.EPSILON,
        -0,
        0,
      ];

      for (const value of specialValues) {
        const result = schema.safeParse(value);
        expect(result.success).toBe(true);
        if (result.success) {
          if (Object.is(value, -0)) {
            expect(Object.is(result.data, -0) || result.data === 0).toBe(true);
          } else {
            expect(result.data).toBe(value);
          }
        }
      }
    });

    it('unicode strings are preserved', () => {
      const schema = canonize(z.string());
      fc.assert(
        fc.property(fc.string({ maxLength: 100 }), (input) => {
          const result = schema.safeParse(input);
          expect(result.success).toBe(true);
          if (result.success) {
            expect(result.data).toBe(input);
          }
        }),
        { numRuns: 500 },
      );
    });
  });
});
