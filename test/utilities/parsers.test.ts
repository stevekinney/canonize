import { describe,expect, it } from 'bun:test';

import {
  isBooleanLikeString,
  isFalsyForNull,
  normalizeString,
  tryParseCSV,
  tryParseJSON,
  tryParseNumber,
  tryParseSpecialNumber,
} from '../../src/utilities/parsers';

describe('tryParseJSON', () => {
  it('parses valid JSON object', () => {
    expect(tryParseJSON('{"a":1,"b":2}')).toEqual({ a: 1, b: 2 });
  });

  it('parses valid JSON array', () => {
    expect(tryParseJSON('[1,2,3]')).toEqual([1, 2, 3]);
  });

  it('parses JSON string', () => {
    expect(tryParseJSON('"hello"')).toBe('hello');
  });

  it('parses JSON number', () => {
    expect(tryParseJSON('42')).toBe(42);
  });

  it('parses JSON boolean', () => {
    expect(tryParseJSON('true')).toBe(true);
    expect(tryParseJSON('false')).toBe(false);
  });

  it('parses JSON null', () => {
    expect(tryParseJSON('null')).toBe(null);
  });

  it('returns null on invalid JSON', () => {
    expect(tryParseJSON('not json')).toBe(null);
    expect(tryParseJSON('{invalid}')).toBe(null);
    expect(tryParseJSON('')).toBe(null);
  });
});

describe('tryParseCSV', () => {
  it('parses comma-separated values', () => {
    expect(tryParseCSV('a,b,c')).toEqual(['a', 'b', 'c']);
  });

  it('trims whitespace from comma-separated values', () => {
    expect(tryParseCSV('a, b, c')).toEqual(['a', 'b', 'c']);
    expect(tryParseCSV(' a , b , c ')).toEqual(['a', 'b', 'c']);
  });

  it('parses semicolon-separated values', () => {
    expect(tryParseCSV('a;b;c')).toEqual(['a', 'b', 'c']);
  });

  it('trims whitespace from semicolon-separated values', () => {
    expect(tryParseCSV('a; b; c')).toEqual(['a', 'b', 'c']);
  });

  it('parses pipe-separated values', () => {
    expect(tryParseCSV('a|b|c')).toEqual(['a', 'b', 'c']);
  });

  it('trims whitespace from pipe-separated values', () => {
    expect(tryParseCSV('a| b| c')).toEqual(['a', 'b', 'c']);
  });

  it('prefers comma over semicolon', () => {
    expect(tryParseCSV('a,b;c')).toEqual(['a', 'b;c']);
  });

  it('prefers comma over pipe', () => {
    expect(tryParseCSV('a,b|c')).toEqual(['a', 'b|c']);
  });

  it('prefers semicolon over pipe', () => {
    expect(tryParseCSV('a;b|c')).toEqual(['a', 'b|c']);
  });

  it('returns null when no delimiters found', () => {
    expect(tryParseCSV('abc')).toBe(null);
    expect(tryParseCSV('123')).toBe(null);
    expect(tryParseCSV('')).toBe(null);
  });
});

describe('tryParseSpecialNumber', () => {
  it('parses hexadecimal numbers', () => {
    expect(tryParseSpecialNumber('0x10')).toBe(16);
    expect(tryParseSpecialNumber('0xFF')).toBe(255);
    expect(tryParseSpecialNumber('0X1A')).toBe(26);
  });

  it('parses octal numbers', () => {
    expect(tryParseSpecialNumber('0o10')).toBe(8);
    expect(tryParseSpecialNumber('0o77')).toBe(63);
    expect(tryParseSpecialNumber('0O12')).toBe(10);
  });

  it('parses binary numbers', () => {
    expect(tryParseSpecialNumber('0b10')).toBe(2);
    expect(tryParseSpecialNumber('0b1111')).toBe(15);
    expect(tryParseSpecialNumber('0B1010')).toBe(10);
  });

  it('handles whitespace', () => {
    expect(tryParseSpecialNumber(' 0x10 ')).toBe(16);
    expect(tryParseSpecialNumber(' 0o10 ')).toBe(8);
    expect(tryParseSpecialNumber(' 0b10 ')).toBe(2);
  });

  it('returns null for invalid formats', () => {
    expect(tryParseSpecialNumber('10')).toBe(null);
    expect(tryParseSpecialNumber('0xZZ')).toBe(null);
    expect(tryParseSpecialNumber('0o88')).toBe(null);
    expect(tryParseSpecialNumber('0b22')).toBe(null);
    expect(tryParseSpecialNumber('')).toBe(null);
  });
});

describe('tryParseNumber', () => {
  it('parses regular numbers', () => {
    expect(tryParseNumber('42')).toBe(42);
    expect(tryParseNumber('3.14')).toBe(3.14);
    expect(tryParseNumber('-10')).toBe(-10);
  });

  it('parses special number formats', () => {
    expect(tryParseNumber('0x10')).toBe(16);
    expect(tryParseNumber('0o10')).toBe(8);
    expect(tryParseNumber('0b10')).toBe(2);
  });

  it('handles whitespace', () => {
    expect(tryParseNumber(' 42 ')).toBe(42);
    expect(tryParseNumber('  3.14  ')).toBe(3.14);
  });

  it('returns null for invalid numbers', () => {
    expect(tryParseNumber('abc')).toBe(null);
    expect(tryParseNumber('12abc')).toBe(null);
    expect(tryParseNumber('NaN')).toBe(null);
  });

  it('returns null for empty string', () => {
    expect(tryParseNumber('')).toBe(null);
    expect(tryParseNumber('   ')).toBe(null);
  });
});

describe('isBooleanLikeString', () => {
  it('returns true for "true"', () => {
    expect(isBooleanLikeString('true')).toBe(true);
    expect(isBooleanLikeString('TRUE')).toBe(true);
    expect(isBooleanLikeString('True')).toBe(true);
    expect(isBooleanLikeString(' true ')).toBe(true);
  });

  it('returns true for "false"', () => {
    expect(isBooleanLikeString('false')).toBe(true);
    expect(isBooleanLikeString('FALSE')).toBe(true);
    expect(isBooleanLikeString('False')).toBe(true);
  });

  it('returns true for "yes"', () => {
    expect(isBooleanLikeString('yes')).toBe(true);
    expect(isBooleanLikeString('YES')).toBe(true);
    expect(isBooleanLikeString('Yes')).toBe(true);
  });

  it('returns true for "no"', () => {
    expect(isBooleanLikeString('no')).toBe(true);
    expect(isBooleanLikeString('NO')).toBe(true);
    expect(isBooleanLikeString('No')).toBe(true);
  });

  it('returns true for "on"', () => {
    expect(isBooleanLikeString('on')).toBe(true);
    expect(isBooleanLikeString('ON')).toBe(true);
    expect(isBooleanLikeString('On')).toBe(true);
  });

  it('returns true for "off"', () => {
    expect(isBooleanLikeString('off')).toBe(true);
    expect(isBooleanLikeString('OFF')).toBe(true);
    expect(isBooleanLikeString('Off')).toBe(true);
  });

  it('returns true for "y"', () => {
    expect(isBooleanLikeString('y')).toBe(true);
    expect(isBooleanLikeString('Y')).toBe(true);
  });

  it('returns true for "n"', () => {
    expect(isBooleanLikeString('n')).toBe(true);
    expect(isBooleanLikeString('N')).toBe(true);
  });

  it('returns true for "t"', () => {
    expect(isBooleanLikeString('t')).toBe(true);
    expect(isBooleanLikeString('T')).toBe(true);
  });

  it('returns true for "f"', () => {
    expect(isBooleanLikeString('f')).toBe(true);
    expect(isBooleanLikeString('F')).toBe(true);
  });

  it('returns true for "enabled"', () => {
    expect(isBooleanLikeString('enabled')).toBe(true);
    expect(isBooleanLikeString('ENABLED')).toBe(true);
    expect(isBooleanLikeString('Enabled')).toBe(true);
  });

  it('returns true for "disabled"', () => {
    expect(isBooleanLikeString('disabled')).toBe(true);
    expect(isBooleanLikeString('DISABLED')).toBe(true);
    expect(isBooleanLikeString('Disabled')).toBe(true);
  });

  it('returns true for "1"', () => {
    expect(isBooleanLikeString('1')).toBe(true);
    expect(isBooleanLikeString(' 1 ')).toBe(true);
  });

  it('returns true for "0"', () => {
    expect(isBooleanLikeString('0')).toBe(true);
    expect(isBooleanLikeString(' 0 ')).toBe(true);
  });

  it('returns false for non-boolean strings', () => {
    expect(isBooleanLikeString('maybe')).toBe(false);
    expect(isBooleanLikeString('2')).toBe(false);
    expect(isBooleanLikeString('hello')).toBe(false);
    expect(isBooleanLikeString('')).toBe(false);
  });
});

describe('normalizeString', () => {
  it('converts to lowercase', () => {
    expect(normalizeString('HELLO')).toBe('hello');
    expect(normalizeString('HeLLo')).toBe('hello');
  });

  it('trims whitespace', () => {
    expect(normalizeString(' hello ')).toBe('hello');
    expect(normalizeString('  hello  ')).toBe('hello');
  });

  it('handles both trim and lowercase', () => {
    expect(normalizeString(' HELLO ')).toBe('hello');
  });
});

describe('isFalsyForNull', () => {
  it('returns true for null', () => {
    expect(isFalsyForNull(null)).toBe(true);
  });

  it('returns true for undefined', () => {
    expect(isFalsyForNull(undefined)).toBe(true);
  });

  it('returns true for false', () => {
    expect(isFalsyForNull(false)).toBe(true);
  });

  it('returns true for 0', () => {
    expect(isFalsyForNull(0)).toBe(true);
  });

  it('returns true for -0', () => {
    expect(isFalsyForNull(-0)).toBe(true);
  });

  it('returns true for empty string', () => {
    expect(isFalsyForNull('')).toBe(true);
  });

  it('returns true for BigInt 0n', () => {
    expect(isFalsyForNull(0n)).toBe(true);
  });

  it('returns true for string "null"', () => {
    expect(isFalsyForNull('null')).toBe(true);
    expect(isFalsyForNull('NULL')).toBe(true);
    expect(isFalsyForNull(' null ')).toBe(true);
  });

  it('returns true for string "undefined"', () => {
    expect(isFalsyForNull('undefined')).toBe(true);
    expect(isFalsyForNull('UNDEFINED')).toBe(true);
    expect(isFalsyForNull(' undefined ')).toBe(true);
  });

  it('returns true for empty array', () => {
    expect(isFalsyForNull([])).toBe(true);
  });

  it('returns true for empty object', () => {
    expect(isFalsyForNull({})).toBe(true);
  });

  it('returns false for non-empty array', () => {
    expect(isFalsyForNull([1, 2, 3])).toBe(false);
  });

  it('returns false for non-empty object', () => {
    expect(isFalsyForNull({ a: 1 })).toBe(false);
  });

  it('returns false for truthy values', () => {
    expect(isFalsyForNull(true)).toBe(false);
    expect(isFalsyForNull(1)).toBe(false);
    expect(isFalsyForNull('hello')).toBe(false);
    expect(isFalsyForNull(42)).toBe(false);
    expect(isFalsyForNull(1n)).toBe(false);
  });
});
