import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// Custom date schema that allows Invalid Date (Zod v4 rejects Invalid Date by default)
const dateAllowingInvalid = () => z.custom<Date>((val) => val instanceof Date);

// From Date objects - pass through
it('correctly parses a valid Date object', () => {
  const schema = canonize(z.date());
  const date = new Date('2024-01-15T10:30:00.000Z');
  expect(schema.parse(date)).toEqual(date);
});

// From strings - ISO 8601
it('correctly coerces ISO 8601 datetime string', () => {
  const schema = canonize(z.date());
  const result = schema.parse('2024-01-15T10:30:00.000Z');
  expect(result).toEqual(new Date('2024-01-15T10:30:00.000Z'));
});

it('correctly coerces ISO 8601 datetime with timezone offset', () => {
  const schema = canonize(z.date());
  const result = schema.parse('2024-01-15T10:30:00+02:00');
  expect(result).toEqual(new Date('2024-01-15T10:30:00+02:00'));
});

it('correctly coerces ISO 8601 date string', () => {
  const schema = canonize(z.date());
  const result = schema.parse('2024-01-15');
  expect(result).toEqual(new Date('2024-01-15'));
});

it('correctly coerces ISO 8601 datetime with milliseconds', () => {
  const schema = canonize(z.date());
  const result = schema.parse('2024-01-15T10:30:00.123Z');
  expect(result).toEqual(new Date('2024-01-15T10:30:00.123Z'));
});

// From strings - other formats
it('correctly coerces RFC 2822 date string', () => {
  const schema = canonize(z.date());
  const result = schema.parse('Mon, 15 Jan 2024 10:30:00 GMT');
  expect(result).toEqual(new Date('Mon, 15 Jan 2024 10:30:00 GMT'));
});

it('correctly coerces short date string', () => {
  const schema = canonize(z.date());
  const result = schema.parse('1/15/2024');
  expect(result).toEqual(new Date('1/15/2024'));
});

it('correctly coerces long date string', () => {
  const schema = canonize(z.date());
  const result = schema.parse('January 15, 2024');
  expect(result).toEqual(new Date('January 15, 2024'));
});

// From strings - Unix timestamps as strings
it('correctly coerces Unix timestamp string (milliseconds)', () => {
  const schema = canonize(z.date());
  const result = schema.parse('1609459200000');
  expect(result).toEqual(new Date(1609459200000));
});

it('correctly coerces large timestamp string', () => {
  const schema = canonize(z.date());
  const result = schema.parse('1705315800000');
  expect(result).toEqual(new Date(1705315800000));
});

// From strings - empty and whitespace
it('correctly handles empty string as Invalid Date', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse('');
  expect(isNaN(result.getTime())).toBe(true);
});

it('correctly handles whitespace string', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse('   ');
  expect(isNaN(result.getTime())).toBe(true);
});

// From strings - invalid
it('correctly handles invalid date string as Invalid Date', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse('not a date');
  expect(isNaN(result.getTime())).toBe(true);
});

it('correctly handles partially valid date string', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse('2024-13-45'); // invalid month and day
  expect(isNaN(result.getTime())).toBe(true);
});

// From numbers - Unix timestamps
it('correctly coerces Unix timestamp (milliseconds)', () => {
  const schema = canonize(z.date());
  const result = schema.parse(1609459200000);
  expect(result).toEqual(new Date(1609459200000));
});

it('correctly coerces 0 to epoch', () => {
  const schema = canonize(z.date());
  const result = schema.parse(0);
  expect(result).toEqual(new Date(0));
});

it('correctly coerces negative timestamp (before 1970)', () => {
  const schema = canonize(z.date());
  const result = schema.parse(-86400000); // 1 day before epoch
  expect(result).toEqual(new Date(-86400000));
});

it('correctly coerces very large timestamp', () => {
  const schema = canonize(z.date());
  const result = schema.parse(8640000000000000); // max date
  expect(result).toEqual(new Date(8640000000000000));
});

it('correctly handles NaN as Invalid Date', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse(NaN);
  expect(isNaN(result.getTime())).toBe(true);
});

it('correctly handles Infinity', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse(Infinity);
  expect(isNaN(result.getTime())).toBe(true);
});

it('correctly handles -Infinity', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse(-Infinity);
  expect(isNaN(result.getTime())).toBe(true);
});

// From booleans
it('correctly coerces true to Date(1)', () => {
  const schema = canonize(z.date());
  const result = schema.parse(true);
  expect(result).toEqual(new Date(1));
});

it('correctly coerces false to Date(0)', () => {
  const schema = canonize(z.date());
  const result = schema.parse(false);
  expect(result).toEqual(new Date(0));
});

// From null
it('correctly coerces null to Date(0) or epoch', () => {
  const schema = canonize(z.date());
  const result = schema.parse(null);
  expect(result).toEqual(new Date(0));
});

// From arrays
it('correctly coerces array with year, month, day', () => {
  const schema = canonize(z.date());
  const result = schema.parse([2024, 0, 15]); // month is 0-indexed
  expect(result).toEqual(new Date(2024, 0, 15));
});

it('correctly coerces array with year, month, day, hour, min, sec', () => {
  const schema = canonize(z.date());
  const result = schema.parse([2024, 0, 15, 10, 30, 0]);
  expect(result).toEqual(new Date(2024, 0, 15, 10, 30, 0));
});

it('correctly coerces array with single timestamp', () => {
  const schema = canonize(z.date());
  const result = schema.parse([1609459200000]);
  expect(result).toEqual(new Date(1609459200000));
});

it('correctly coerces empty array to epoch', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse([]);
  expect(isNaN(result.getTime())).toBe(true);
});

it('correctly handles array with ISO string', () => {
  const schema = canonize(z.date());
  const result = schema.parse(['2024-01-15T10:30:00.000Z']);
  expect(result).toEqual(new Date('2024-01-15T10:30:00.000Z'));
});

it('correctly coerces array with partial date info', () => {
  const schema = canonize(z.date());
  const result = schema.parse([2024, 0]); // year and month only
  expect(result).toEqual(new Date(2024, 0));
});

it('correctly handles nested arrays', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse([[2024, 0, 15]]);
  expect(isNaN(result.getTime())).toBe(true);
});

// From objects
it('correctly coerces object with year, month, day properties', () => {
  const schema = canonize(z.date());
  const result = schema.parse({ year: 2024, month: 1, day: 15 }); // month is 1-indexed in object
  expect(result).toEqual(new Date(2024, 0, 15)); // but 0-indexed in Date constructor
});

it('correctly coerces object with timestamp property', () => {
  const schema = canonize(z.date());
  const result = schema.parse({ timestamp: 1609459200000 });
  expect(result).toEqual(new Date(1609459200000));
});

it('correctly coerces object with date string property', () => {
  const schema = canonize(z.date());
  const result = schema.parse({ date: '2024-01-15T10:30:00.000Z' });
  expect(result).toEqual(new Date('2024-01-15T10:30:00.000Z'));
});

it('correctly handles object with valueOf returning timestamp', () => {
  const schema = canonize(z.date());
  const obj = {
    valueOf() {
      return 1609459200000;
    },
  };
  const result = schema.parse(obj);
  expect(result).toEqual(new Date(1609459200000));
});

it('correctly handles object with toString returning ISO string', () => {
  const schema = canonize(z.date());
  const obj = {
    toString() {
      return '2024-01-15T10:30:00.000Z';
    },
  };
  const result = schema.parse(obj);
  expect(result).toEqual(new Date('2024-01-15T10:30:00.000Z'));
});

it('correctly handles empty object', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse({});
  expect(isNaN(result.getTime())).toBe(true);
});

it('correctly handles object with missing properties', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse({ year: 2024 }); // missing month and day
  expect(isNaN(result.getTime())).toBe(true);
});

// Edge cases
it('correctly handles leap year date', () => {
  const schema = canonize(z.date());
  const result = schema.parse('2024-02-29');
  expect(result).toEqual(new Date('2024-02-29'));
});

it('correctly handles end of year date', () => {
  const schema = canonize(z.date());
  const result = schema.parse('2024-12-31');
  expect(result).toEqual(new Date('2024-12-31'));
});

it('correctly handles start of year date', () => {
  const schema = canonize(z.date());
  const result = schema.parse('2024-01-01');
  expect(result).toEqual(new Date('2024-01-01'));
});

// Invalid Date object distinction
it('correctly distinguishes Invalid Date from valid Date', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse('invalid date string');
  expect(result instanceof Date).toBe(true);
  expect(isNaN(result.getTime())).toBe(true);
});

it('correctly handles new Date("invalid")', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse(new Date('invalid'));
  expect(isNaN(result.getTime())).toBe(true);
});

// Date boundary - year 0
it('correctly handles year 0 date', () => {
  const schema = canonize(z.date());
  const result = schema.parse('0000-01-01T00:00:00.000Z');
  expect(result.getFullYear()).toBe(0);
});

// Date boundary - max date (year 275760)
it('correctly handles max date boundary', () => {
  const schema = canonize(z.date());
  const result = schema.parse(8640000000000000); // max timestamp
  expect(result.getTime()).toBe(8640000000000000);
});

it('correctly handles date near year 275760', () => {
  const schema = canonize(z.date());
  const result = schema.parse('+275760-09-13T00:00:00.000Z');
  expect(result.getTime()).toBe(8640000000000000);
});

// Date boundary - min date (year -271821)
it('correctly handles min date boundary', () => {
  const schema = canonize(z.date());
  const result = schema.parse(-8640000000000000); // min timestamp
  expect(result.getTime()).toBe(-8640000000000000);
});

// Date overflow
it('correctly handles timestamp beyond max', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse(8640000000000001);
  expect(isNaN(result.getTime())).toBe(true);
});

// Date underflow
it('correctly handles timestamp before min', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse(-8640000000000001);
  expect(isNaN(result.getTime())).toBe(true);
});

// BigInt timestamp coercion
it('correctly coerces BigInt timestamp', () => {
  const schema = canonize(z.date());
  const result = schema.parse(1609459200000n);
  expect(result).toEqual(new Date(1609459200000));
});

it('correctly coerces large BigInt timestamp', () => {
  const schema = canonize(z.date());
  const result = schema.parse(8640000000000000n);
  expect(result.getTime()).toBe(8640000000000000);
});

// Invalid leap year dates
it('correctly handles invalid leap year (2023-02-29)', () => {
  const schema = canonize(z.date());
  const result = schema.parse('2023-02-29');
  // JavaScript Date rolls over to March 1
  expect(result.getMonth()).toBe(2); // March (0-indexed)
  expect(result.getDate()).toBe(1);
});

it('correctly handles invalid date (month 13)', () => {
  const schema = canonize(dateAllowingInvalid());
  const result = schema.parse('2024-13-01');
  expect(isNaN(result.getTime())).toBe(true);
});

// Array with milliseconds component
it('correctly coerces array with milliseconds', () => {
  const schema = canonize(z.date());
  const result = schema.parse([2024, 0, 15, 10, 30, 0, 500]);
  expect(result).toEqual(new Date(2024, 0, 15, 10, 30, 0, 500));
});

it('correctly coerces array with all time components', () => {
  const schema = canonize(z.date());
  const result = schema.parse([2024, 0, 15, 10, 30, 45, 123]);
  expect(result.getMilliseconds()).toBe(123);
});

// Objects with Date-like methods
it('correctly handles object with getTime method', () => {
  const schema = canonize(z.date());
  const obj = {
    getTime() {
      return 1609459200000;
    },
  };
  const result = schema.parse(obj);
  expect(result).toEqual(new Date(1609459200000));
});

it('correctly handles object with toISOString method', () => {
  const schema = canonize(z.date());
  const obj = {
    toISOString() {
      return '2024-01-15T10:30:00.000Z';
    },
  };
  const result = schema.parse(obj);
  expect(result).toEqual(new Date('2024-01-15T10:30:00.000Z'));
});

// Zod wrappers - .optional()
it('correctly handles optional date with value', () => {
  const schema = canonize(z.date().optional());
  const date = new Date('2024-01-15');
  expect(schema.parse(date)).toEqual(date);
});

it('correctly handles optional date with undefined', () => {
  const schema = canonize(z.date().optional());
  expect(schema.parse(undefined)).toBe(undefined);
});

it('correctly coerces string to optional date', () => {
  const schema = canonize(z.date().optional());
  const result = schema.parse('2024-01-15T10:30:00.000Z');
  expect(result).toBeInstanceOf(Date);
});

// Zod wrappers - .nullable()
it('correctly handles nullable date with value', () => {
  const schema = canonize(z.date().nullable());
  const date = new Date('2024-01-15');
  expect(schema.parse(date)).toEqual(date);
});

it('correctly handles nullable date with null', () => {
  const schema = canonize(z.date().nullable());
  expect(schema.parse(null)).toBe(null);
});

it('correctly coerces timestamp to nullable date', () => {
  const schema = canonize(z.date().nullable());
  const result = schema.parse(1609459200000);
  expect(result).toEqual(new Date(1609459200000));
});

// Zod wrappers - .default()
it('correctly handles default date with value', () => {
  const defaultDate = new Date('2024-01-01');
  const schema = canonize(z.date().default(defaultDate));
  const date = new Date('2024-01-15');
  expect(schema.parse(date)).toEqual(date);
});

it('correctly uses default when undefined', () => {
  const defaultDate = new Date('2024-01-01');
  const schema = canonize(z.date().default(defaultDate));
  expect(schema.parse(undefined)).toEqual(defaultDate);
});

it('correctly coerces with default', () => {
  const defaultDate = new Date('2024-01-01');
  const schema = canonize(z.date().default(defaultDate));
  const result = schema.parse('2024-01-15T10:30:00.000Z');
  expect(result).toEqual(new Date('2024-01-15T10:30:00.000Z'));
});

// Zod wrappers - .catch()
it('correctly handles catch date with valid value', () => {
  const catchDate = new Date('2024-01-01');
  const schema = canonize(z.date().catch(catchDate));
  const date = new Date('2024-01-15');
  expect(schema.parse(date)).toEqual(date);
});

it('correctly coerces ISO string with catch', () => {
  const catchDate = new Date('2024-01-01');
  const schema = canonize(z.date().catch(catchDate));
  const result = schema.parse('2024-01-15T10:30:00.000Z');
  expect(result).toEqual(new Date('2024-01-15T10:30:00.000Z'));
});

// Error path and edge case coverage
it('handles small unix timestamp in seconds', () => {
  const schema = canonize(z.date());
  // Timestamp 946684800 = 2000-01-01 00:00:00 UTC (in seconds)
  // Since it's < 10000000000 and > 0, should be multiplied by 1000
  const result = schema.parse('946684800');
  expect(result).toEqual(new Date(946684800 * 1000));
});

it('handles JSON parsing fallback in string coercion', () => {
  const schema = canonize(z.date());
  // JSON with ISO date string
  const result = schema.parse('"2024-01-15T00:00:00.000Z"');
  // Will parse JSON (gets the string), then coerce to date
  expect(result).toEqual(new Date('2024-01-15T00:00:00.000Z'));
});

it('handles invalid date from empty array', () => {
  const schema = canonize(z.date());
  // Empty array coerces to Invalid Date, which Zod rejects
  expect(() => schema.parse([])).toThrow();
});
