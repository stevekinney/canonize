import { describe, expect, it } from 'bun:test';

import { createCanonizePrimitive, createCanonizeSchema } from '../src/create-schema.js';

describe('createCanonizePrimitive', () => {
  it('creates a string schema', () => {
    const schema = createCanonizePrimitive('string');
    expect(schema.parse(123)).toBe('123');
  });

  it('creates a number schema', () => {
    const schema = createCanonizePrimitive('number');
    expect(schema.parse('42')).toBe(42);
  });

  it('creates a boolean schema', () => {
    const schema = createCanonizePrimitive('boolean');
    expect(schema.parse('true')).toBe(true);
    expect(schema.parse('false')).toBe(false);
    expect(schema.parse(0)).toBe(false);
    expect(schema.parse(NaN)).toBe(false);
    expect(schema.parse(true)).toBe(true);
    expect(schema.parse(null)).toBe(false);
  });

  it('creates a null schema', () => {
    const schema = createCanonizePrimitive('null');
    expect(schema.parse('')).toBeNull();
    expect(schema.parse(null)).toBeNull();
  });
});

describe('createCanonizeSchema', () => {
  it('builds a zod object from primitive definitions', () => {
    const schema = createCanonizeSchema({
      name: 'string',
      age: 'number',
      active: 'boolean',
      deletedAt: 'null',
    });

    const result = schema.parse({
      name: 123,
      age: '42',
      active: 'yes',
      deletedAt: '',
    });

    expect(result).toEqual({
      name: '123',
      age: 42,
      active: true,
      deletedAt: null,
    });
  });
});
