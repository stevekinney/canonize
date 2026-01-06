import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

it('passes through unsupported schemas using fallback logic', () => {
  const schema = canonize(z.undefined());
  expect(schema.parse(undefined)).toBeUndefined();
});
