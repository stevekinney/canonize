import { normalizeString } from '../utilities/parsers.js';
import { coerceToNumber } from './number.js';

/**
 * Coerce value to enum (case-insensitive string matching, numeric index support)
 */
export function coerceToEnum(
  value: unknown,
  enumValues: readonly any[],
  enumEntries?: any,
): any {
  // Handle null/undefined - check if "null"/"undefined" is in enum values
  if (value === null) {
    // Check if "null" is an enum value
    for (const enumValue of enumValues) {
      if (enumValue === 'null' || enumValue === null) {
        return enumValue;
      }
    }
    throw new Error(`Cannot coerce null to enum`);
  }

  if (value === undefined) {
    // Check if "undefined" is an enum value
    for (const enumValue of enumValues) {
      if (enumValue === 'undefined' || enumValue === undefined) {
        return enumValue;
      }
    }
    throw new Error(`Cannot coerce undefined to enum`);
  }

  // Handle arrays - extract first element, or numeric index
  const isValidEnumIndex = (input: number): boolean =>
    Number.isInteger(input) && input >= 0 && input < enumValues.length;

  if (Array.isArray(value)) {
    if (value.length === 0) {
      throw new Error(`Cannot coerce empty array to enum`);
    }

    const first = value[0];
    if (typeof first === 'number' && isValidEnumIndex(first)) {
      return enumValues[first];
    }

    if (value.length >= 1) return coerceToEnum(first, enumValues, enumEntries);
  }

  // If enumEntries is provided (for numeric enums), check if value is a key FIRST
  // This handles cases like "Red" → 0 for numeric enums
  if (enumEntries && typeof value === 'string') {
    // Check for exact key match first
    if (value in enumEntries) {
      const result = enumEntries[value];
      // Return if it's a valid enum value (not a reverse mapping)
      if (enumValues.includes(result)) {
        return result;
      }
    }

    // Check for case-insensitive key match
    const normalized = normalizeString(value);
    for (const key of Object.keys(enumEntries)) {
      if (normalizeString(key) === normalized) {
        const result = enumEntries[key];
        // Return if it's a valid enum value (not a reverse mapping)
        if (enumValues.includes(result)) {
          return result;
        }
      }
    }
  }

  // Check if value matches any enum value (case-insensitive for strings)
  for (const enumValue of enumValues) {
    if (typeof enumValue === 'string' && typeof value === 'string') {
      if (normalizeString(enumValue) === normalizeString(value)) {
        return enumValue;
      }
    } else if (enumValue === value) {
      return enumValue;
    }
  }

  // Try numeric index coercion (but only for string/mixed enums, not pure numeric enums)
  // For numeric enums (where all values are numbers), don't use array indexing
  const allNumeric = enumValues.every((v) => typeof v === 'number');

  if (!allNumeric && (typeof value === 'number' || typeof value === 'boolean')) {
    const index = typeof value === 'boolean' ? (value ? 1 : 0) : value;
    if (Number.isInteger(index) && index >= 0 && index < enumValues.length) {
      return enumValues[index];
    }
  }

  // Try converting string to number for index or direct value match (but skip empty strings)
  if (typeof value === 'string' && value.trim() !== '') {
    const num = coerceToNumber(value);
    if (!isNaN(num)) {
      // First check if the numeric value is directly in the enum
      if (enumValues.includes(num)) {
        return num;
      }

      // Otherwise try as array index (but not for pure numeric enums)
      if (!allNumeric && isValidEnumIndex(num)) return enumValues[num]!;
    }
  }

  // Try BigInt to index (but not for pure numeric enums)
  if (!allNumeric && typeof value === 'bigint') {
    const num = Number(value);
    if (Number.isInteger(num) && num >= 0 && num < enumValues.length) {
      return enumValues[num];
    }
  }

  throw new Error(`Cannot coerce value to enum`);
}

/**
 * Coerce value to native enum
 */
export function coerceToNativeEnum(value: unknown, enumObj: any): any {
  // Get all enum values
  const enumValues = Object.values(enumObj);

  // Try direct match first
  if (enumValues.includes(value)) {
    return value;
  }

  // Case-insensitive string matching
  if (typeof value === 'string') {
    const normalized = normalizeString(value);
    for (const [key, val] of Object.entries(enumObj)) {
      if (!isNumericKey(key) && normalizeString(key) === normalized) {
        return val;
      }
    }
  }

  // Numeric matching
  if (typeof value === 'number' || typeof value === 'string') {
    const num = typeof value === 'number' ? value : coerceToNumber(value);
    if (!isNaN(num) && enumValues.includes(num)) {
      return num;
    }
  }

  throw new Error('Cannot coerce value to native enum');
}

function isNumericKey(key: string): boolean {
  if (key === '') return false;
  return !Number.isNaN(Number(key));
}
