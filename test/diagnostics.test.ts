import { expect, it } from 'bun:test';
import * as z from 'zod';

import { createRepairHints, safeParseWithReport } from '../src/index.js';

it('collects coercion warnings during parsing', () => {
  const schema = z.object({
    count: z.number(),
    enabled: z.boolean(),
    tags: z.array(z.number()),
  });

  const result = safeParseWithReport(schema, {
    count: '42',
    enabled: 'yes',
    tags: '1,2',
  });

  expect(result.success).toBe(true);
  expect(result.report.warnings).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ path: ['count'], code: 'coerced' }),
      expect.objectContaining({ path: ['enabled'], code: 'coerced' }),
      expect.objectContaining({ path: ['tags', 0], code: 'coerced' }),
    ]),
  );
});

it('creates repair hints from validation errors', () => {
  const schema = z.object({
    count: z.number(),
    name: z.string().min(1),
  });

  const result = safeParseWithReport(schema, { count: 'nope', name: '' });

  expect(result.success).toBe(false);
  if (!result.success) {
    const hints = createRepairHints(result.error);
    expect(hints.some((hint) => hint.path === 'count')).toBe(true);
    expect(hints.some((hint) => hint.path === 'name')).toBe(true);
  }
});
