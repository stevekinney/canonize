import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

const Colors = z.enum(['red', 'green', 'blue']);

// From strings - exact match
it('correctly parses exact string match', () => {
  const schema = canonize(Colors);
  expect(schema.parse('red')).toBe('red');
});

it('correctly parses all enum values', () => {
  const schema = canonize(Colors);
  expect(schema.parse('red')).toBe('red');
  expect(schema.parse('green')).toBe('green');
  expect(schema.parse('blue')).toBe('blue');
});

// From strings - case variations
it('correctly handles case-insensitive match for "Red"', () => {
  const schema = canonize(Colors);
  expect(schema.parse('Red')).toBe('red');
});

it('correctly handles uppercase match', () => {
  const schema = canonize(Colors);
  expect(schema.parse('RED')).toBe('red');
});

it('correctly handles mixed case match', () => {
  const schema = canonize(Colors);
  expect(schema.parse('GrEeN')).toBe('green');
});

it('correctly handles all caps for all values', () => {
  const schema = canonize(Colors);
  expect(schema.parse('BLUE')).toBe('blue');
});

// From strings - whitespace handling
it('correctly handles leading/trailing whitespace', () => {
  const schema = canonize(Colors);
  expect(schema.parse(' red ')).toBe('red');
});

it('correctly handles tab whitespace', () => {
  const schema = canonize(Colors);
  expect(schema.parse('\tgreen\t')).toBe('green');
});

it('correctly handles newline whitespace', () => {
  const schema = canonize(Colors);
  expect(schema.parse('\nblue\n')).toBe('blue');
});

it('correctly handles mixed whitespace', () => {
  const schema = canonize(Colors);
  expect(schema.parse('  \n\tred\t\n  ')).toBe('red');
});

// From strings - non-matching
it('throws on non-matching string', () => {
  const schema = canonize(Colors);
  expect(() => schema.parse('yellow')).toThrow();
});

it('throws on empty string', () => {
  const schema = canonize(Colors);
  expect(() => schema.parse('')).toThrow();
});

it('throws on partial match', () => {
  const schema = canonize(Colors);
  expect(() => schema.parse('re')).toThrow();
});

// From numbers - index into enum values
it('correctly coerces 0 to first enum value', () => {
  const schema = canonize(Colors);
  expect(schema.parse(0)).toBe('red');
});

it('correctly coerces 1 to second enum value', () => {
  const schema = canonize(Colors);
  expect(schema.parse(1)).toBe('green');
});

it('correctly coerces 2 to third enum value', () => {
  const schema = canonize(Colors);
  expect(schema.parse(2)).toBe('blue');
});

it('throws on out of range positive index', () => {
  const schema = canonize(Colors);
  expect(() => schema.parse(3)).toThrow();
});

it('throws on out of range large index', () => {
  const schema = canonize(Colors);
  expect(() => schema.parse(100)).toThrow();
});

it('throws on negative index', () => {
  const schema = canonize(Colors);
  expect(() => schema.parse(-1)).toThrow();
});

it('throws on float index', () => {
  const schema = canonize(Colors);
  expect(() => schema.parse(1.5)).toThrow();
});

// From booleans
it('correctly coerces true to second value (index 1)', () => {
  const schema = canonize(Colors);
  expect(schema.parse(true)).toBe('green');
});

it('correctly coerces false to first value (index 0)', () => {
  const schema = canonize(Colors);
  expect(schema.parse(false)).toBe('red');
});

// Enum with boolean-like strings
const BoolStrings = z.enum(['true', 'false']);

it('correctly handles enum containing "true" string with boolean true', () => {
  const schema = canonize(BoolStrings);
  expect(schema.parse(true)).toBe('false'); // index 1
});

it('correctly handles enum containing "false" string with boolean false', () => {
  const schema = canonize(BoolStrings);
  expect(schema.parse(false)).toBe('true'); // index 0
});

it('correctly handles enum containing "true" string with string "true"', () => {
  const schema = canonize(BoolStrings);
  expect(schema.parse('true')).toBe('true');
});

// From null
const NullableEnum = z.enum(['null', 'undefined', 'value']);

it('correctly handles enum containing "null" with null input', () => {
  const schema = canonize(NullableEnum);
  expect(schema.parse(null)).toBe('null');
});

it('throws on null when enum does not contain "null"', () => {
  const schema = canonize(Colors);
  expect(() => schema.parse(null)).toThrow();
});

// From arrays
it('correctly coerces array with matching string to enum value', () => {
  const schema = canonize(Colors);
  expect(schema.parse(['red'])).toBe('red');
});

it('correctly coerces array with number index', () => {
  const schema = canonize(Colors);
  expect(schema.parse([1])).toBe('green');
});

it('correctly coerces array with first element matching', () => {
  const schema = canonize(Colors);
  expect(schema.parse(['blue', 'red'])).toBe('blue');
});

it('throws on empty array', () => {
  const schema = canonize(Colors);
  expect(() => schema.parse([])).toThrow();
});

it('throws on array with non-matching first element', () => {
  const schema = canonize(Colors);
  expect(() => schema.parse(['yellow'])).toThrow();
});

// Native TypeScript enums - numeric
enum NumericColor {
  Red = 0,
  Green = 1,
  Blue = 2,
}

const NumericColorSchema = z.enum(NumericColor);

it('correctly parses numeric enum by value', () => {
  const schema = canonize(NumericColorSchema);
  expect(schema.parse(0)).toBe(NumericColor.Red);
});

it('correctly parses numeric enum by string name', () => {
  const schema = canonize(NumericColorSchema);
  expect(schema.parse('Red')).toBe(NumericColor.Red);
});

it('correctly handles case-insensitive numeric enum name', () => {
  const schema = canonize(NumericColorSchema);
  expect(schema.parse('red')).toBe(NumericColor.Red);
});

it('correctly parses all numeric enum values', () => {
  const schema = canonize(NumericColorSchema);
  expect(schema.parse(0)).toBe(NumericColor.Red);
  expect(schema.parse(1)).toBe(NumericColor.Green);
  expect(schema.parse(2)).toBe(NumericColor.Blue);
});

// Native TypeScript enums - string
enum StringColor {
  Red = 'red',
  Green = 'green',
  Blue = 'blue',
}

const StringColorSchema = z.enum(StringColor);

it('correctly parses string enum by value', () => {
  const schema = canonize(StringColorSchema);
  expect(schema.parse('red')).toBe(StringColor.Red);
});

it('correctly parses string enum by name', () => {
  const schema = canonize(StringColorSchema);
  expect(schema.parse('Red')).toBe(StringColor.Red);
});

it('correctly handles case variations in string enum', () => {
  const schema = canonize(StringColorSchema);
  expect(schema.parse('RED')).toBe(StringColor.Red);
});

it('correctly parses all string enum values', () => {
  const schema = canonize(StringColorSchema);
  expect(schema.parse('red')).toBe(StringColor.Red);
  expect(schema.parse('green')).toBe(StringColor.Green);
  expect(schema.parse('blue')).toBe(StringColor.Blue);
});

// Mixed numeric enum (with explicit values)
enum NumericMixedEnum {
  First = 1,
  Second = 5,
  Third = 10,
}

const NumericMixedEnumSchema = z.enum(NumericMixedEnum);

it('correctly parses mixed numeric enum by explicit value', () => {
  const schema = canonize(NumericMixedEnumSchema);
  expect(schema.parse(1)).toBe(NumericMixedEnum.First);
  expect(schema.parse(5)).toBe(NumericMixedEnum.Second);
  expect(schema.parse(10)).toBe(NumericMixedEnum.Third);
});

it('correctly parses mixed numeric enum by name', () => {
  const schema = canonize(NumericMixedEnumSchema);
  expect(schema.parse('First')).toBe(NumericMixedEnum.First);
  expect(schema.parse('Second')).toBe(NumericMixedEnum.Second);
});

it('throws on non-explicit numeric value in mixed enum', () => {
  const schema = canonize(NumericMixedEnumSchema);
  expect(() => schema.parse(2)).toThrow();
  expect(() => schema.parse(3)).toThrow();
});

// Object-literal enums
const Size = {
  Small: 'small',
  Medium: 'medium',
  Large: 'large',
} as const;

const SizeSchema = z.enum(Size);

it('correctly parses object-literal enum by value', () => {
  const schema = canonize(SizeSchema);
  expect(schema.parse('small')).toBe(Size.Small);
});

it('correctly parses object-literal enum by key', () => {
  const schema = canonize(SizeSchema);
  expect(schema.parse('Small')).toBe(Size.Small);
});

it('correctly handles case variations in object-literal enum', () => {
  const schema = canonize(SizeSchema);
  expect(schema.parse('MEDIUM')).toBe(Size.Medium);
});

// Numeric strings matching numeric enum values
it('correctly coerces numeric string to numeric enum', () => {
  const schema = canonize(NumericColorSchema);
  expect(schema.parse('0')).toBe(NumericColor.Red);
});

it('correctly coerces "1" to numeric enum value', () => {
  const schema = canonize(NumericColorSchema);
  expect(schema.parse('1')).toBe(NumericColor.Green);
});

it('correctly coerces "2" to numeric enum value', () => {
  const schema = canonize(NumericColorSchema);
  expect(schema.parse('2')).toBe(NumericColor.Blue);
});

// Unicode enum values
const UnicodeEnum = z.enum(['café', 'naïve', '日本語']);

it('correctly handles unicode enum values', () => {
  const schema = canonize(UnicodeEnum);
  expect(schema.parse('café')).toBe('café');
});

it('correctly handles japanese enum values', () => {
  const schema = canonize(UnicodeEnum);
  expect(schema.parse('日本語')).toBe('日本語');
});

// Emoji in enum values
const EmojiEnum = z.enum(['👍', '👎', '🎉']);

it('correctly handles emoji enum values', () => {
  const schema = canonize(EmojiEnum);
  expect(schema.parse('👍')).toBe('👍');
});

it('correctly handles party emoji', () => {
  const schema = canonize(EmojiEnum);
  expect(schema.parse('🎉')).toBe('🎉');
});

// Negative numeric enum values
enum NegativeEnum {
  MinusTwo = -2,
  MinusOne = -1,
  Zero = 0,
  One = 1,
}

const NegativeEnumSchema = z.enum(NegativeEnum);

it('correctly handles negative numeric enum values', () => {
  const schema = canonize(NegativeEnumSchema);
  expect(schema.parse(-2)).toBe(NegativeEnum.MinusTwo);
  expect(schema.parse(-1)).toBe(NegativeEnum.MinusOne);
});

it('correctly parses negative enum by name', () => {
  const schema = canonize(NegativeEnumSchema);
  expect(schema.parse('MinusTwo')).toBe(NegativeEnum.MinusTwo);
});

// BigInt to enum
it('correctly coerces BigInt to enum index', () => {
  const schema = canonize(Colors);
  expect(schema.parse(0n)).toBe('red');
  expect(schema.parse(1n)).toBe('green');
  expect(schema.parse(2n)).toBe('blue');
});

it('throws on BigInt out of range', () => {
  const schema = canonize(Colors);
  expect(() => schema.parse(3n)).toThrow();
});

// Enum with "undefined" as value
it('correctly parses undefined as enum value when it exists', () => {
  const EnumWithUndefined = z.enum(['undefined', 'null', 'other']);
  const schema = canonize(EnumWithUndefined);
  expect(schema.parse(undefined)).toBe('undefined');
});

it('throws when undefined is not an enum value', () => {
  const schema = canonize(Colors);
  expect(() => schema.parse(undefined)).toThrow();
});

// Array with numeric index
it('correctly uses array first element as numeric index', () => {
  const schema = canonize(Colors);
  expect(schema.parse([0])).toBe('red');
  expect(schema.parse([1])).toBe('green');
  expect(schema.parse([2])).toBe('blue');
});

// Nested array coercion
it('correctly handles nested array coercion', () => {
  const schema = canonize(Colors);
  expect(schema.parse([['red']])).toBe('red');
  expect(schema.parse([[1]])).toBe('green');
});

// String to number for array index
it('correctly coerces string number to array index', () => {
  const schema = canonize(Colors);
  expect(schema.parse('0')).toBe('red');
  expect(schema.parse('1')).toBe('green');
  expect(schema.parse('2')).toBe('blue');
});

// Native TypeScript enum tests
enum StringEnum {
  Red = 'red',
  Green = 'green',
  Blue = 'blue',
}

enum NumericEnum {
  Zero = 0,
  One = 1,
  Two = 2,
}

enum MixedEnum {
  First = 'first',
  Second = 2,
  Third = 'third',
}

it('correctly parses native string enum by value', () => {
  const schema = canonize(z.nativeEnum(StringEnum));
  expect(schema.parse('red')).toBe('red');
  expect(schema.parse('green')).toBe('green');
  expect(schema.parse('blue')).toBe('blue');
});

it('correctly parses native string enum by key', () => {
  const schema = canonize(z.nativeEnum(StringEnum));
  expect(schema.parse('Red')).toBe('red');
  expect(schema.parse('Green')).toBe('green');
  expect(schema.parse('Blue')).toBe('blue');
});

it('correctly parses native string enum case-insensitively', () => {
  const schema = canonize(z.nativeEnum(StringEnum));
  expect(schema.parse('RED')).toBe('red');
  expect(schema.parse('red')).toBe('red');
  expect(schema.parse('Red')).toBe('red');
});

it('correctly parses native numeric enum by value', () => {
  const schema = canonize(z.nativeEnum(NumericEnum));
  expect(schema.parse(0)).toBe(0);
  expect(schema.parse(1)).toBe(1);
  expect(schema.parse(2)).toBe(2);
});

it('correctly parses native numeric enum by string number', () => {
  const schema = canonize(z.nativeEnum(NumericEnum));
  expect(schema.parse('0')).toBe(0);
  expect(schema.parse('1')).toBe(1);
  expect(schema.parse('2')).toBe(2);
});

it('correctly parses native numeric enum by key name', () => {
  const schema = canonize(z.nativeEnum(NumericEnum));
  expect(schema.parse('Zero')).toBe(0);
  expect(schema.parse('One')).toBe(1);
  expect(schema.parse('Two')).toBe(2);
});

it('correctly parses native mixed enum', () => {
  const schema = canonize(z.nativeEnum(MixedEnum));
  expect(schema.parse('first')).toBe('first');
  expect(schema.parse(2)).toBe(2);
  expect(schema.parse('third')).toBe('third');
});

it('throws on invalid native enum value', () => {
  const schema = canonize(z.nativeEnum(StringEnum));
  expect(() => schema.parse('yellow')).toThrow();
  expect(() => schema.parse(999)).toThrow();
});
