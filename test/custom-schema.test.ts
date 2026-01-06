import { describe, expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

describe('custom schema coercion', () => {
  it('returns the original value when the predicate is missing', () => {
    const baseSchema = z.any();
    // Pretend this schema identifies as a custom schema but doesn't expose the predicate hook
    (baseSchema as any)._def.type = 'custom';
    (baseSchema as any)._def.typeName = 'custom';
    (baseSchema as any)._def.fn = undefined;

    const schema = canonize(baseSchema);
    const original = { magic: 42 };

    expect(schema.parse(original)).toBe(original);
  });

  it('continues iterating when a coercion attempt throws', () => {
    const schema = canonize(z.custom((val) => typeof val === 'string' && val === 'ok'));

    const circular: Record<string, unknown> = {};
    circular.self = circular;

    expect(() => schema.parse(circular)).toThrow();
  });

  it('recovers when the predicate throws before a later attempt succeeds', () => {
    const schema = canonize(
      z.custom((val): val is string => {
        if (typeof val !== 'string') {
          throw new Error('Need a string');
        }
        return true;
      }),
    );

    expect(schema.parse(42)).toBe('42');
  });
});
