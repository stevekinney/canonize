import * as z from 'zod';

import { coerceToBoolean } from './coercers/boolean.js';
import { coerceToNull } from './coercers/null.js';

export type CanonizePrimitive = 'string' | 'number' | 'boolean' | 'null';

const primitiveFactories: Record<CanonizePrimitive, () => z.ZodTypeAny> = {
  string: () => z.coerce.string(),
  number: () => z.coerce.number(),
  boolean: () => getStringBool(),
  null: () => getNullCoercion(),
};

export function createCanonizePrimitive(primitive: CanonizePrimitive) {
  return primitiveFactories[primitive]();
}

export function createCanonizeSchema<T extends Record<string, CanonizePrimitive>>(
  schema: T,
) {
  const shape = Object.fromEntries(
    Object.entries(schema).map(([key, primitive]) => [
      key,
      createCanonizePrimitive(primitive),
    ]),
  ) as { [K in keyof T]: ReturnType<typeof createCanonizePrimitive> };

  return z.object(shape);
}

type ExtendedCoerce = typeof z.coerce & {
  stringbool?: () => z.ZodType<boolean>;
  null?: () => z.ZodType<null>;
};

const coerceHelpers = z.coerce as ExtendedCoerce;

const stringBoolFactory: () => z.ZodType<boolean> =
  typeof coerceHelpers.stringbool === 'function'
    ? () => coerceHelpers.stringbool!()
    : () => z.preprocess((value) => coerceToBoolean(value), z.boolean());

const nullFactory: () => z.ZodType<null> =
  typeof coerceHelpers.null === 'function'
    ? () => coerceHelpers.null!()
    : () => z.preprocess((value) => coerceToNull(value), z.null());

function getStringBool() {
  return stringBoolFactory();
}

function getNullCoercion() {
  return nullFactory();
}
