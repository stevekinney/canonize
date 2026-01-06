/**
 * Try to parse a JSON string
 */
export function tryParseJSON(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

/**
 * Try to parse a delimited string to array (CSV, semicolon, pipe)
 */
export function tryParseCSV(value: string): string[] | null {
  // Try comma first
  if (value.includes(',')) {
    return value.split(',').map((s) => s.trim());
  }
  // Try semicolon
  if (value.includes(';')) {
    return value.split(';').map((s) => s.trim());
  }
  // Try pipe
  if (value.includes('|')) {
    return value.split('|').map((s) => s.trim());
  }
  return null;
}

/**
 * Try to parse a hex/octal/binary number string
 */
export function tryParseSpecialNumber(value: string): number | null {
  const trimmed = value.trim();

  // Hex: 0x or 0X
  if (/^0x[0-9a-f]+$/i.test(trimmed)) {
    return parseInt(trimmed, 16);
  }

  // Octal: 0o or 0O
  if (/^0o[0-7]+$/i.test(trimmed)) {
    return parseInt(trimmed.slice(2), 8);
  }

  // Binary: 0b or 0B
  if (/^0b[01]+$/i.test(trimmed)) {
    return parseInt(trimmed.slice(2), 2);
  }

  return null;
}

/**
 * Try to parse a string to number
 */
export function tryParseNumber(value: string): number | null {
  // Try special formats first
  const special = tryParseSpecialNumber(value);
  if (special !== null) return special;

  // Try regular number parsing
  const trimmed = value.trim();
  if (trimmed === '') return null;

  const num = Number(trimmed);
  if (isNaN(num)) return null;

  return num;
}

/**
 * Check if a string looks like a boolean
 */
export function isBooleanLikeString(value: string): boolean {
  const lower = value.trim().toLowerCase();
  return (
    lower === 'true' ||
    lower === 'false' ||
    lower === 'yes' ||
    lower === 'no' ||
    lower === 'on' ||
    lower === 'off' ||
    lower === 'y' ||
    lower === 'n' ||
    lower === 't' ||
    lower === 'f' ||
    lower === 'enabled' ||
    lower === 'disabled' ||
    lower === '1' ||
    lower === '0'
  );
}

/**
 * Normalize a string for case-insensitive comparison
 */
export function normalizeString(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Check if value is falsy for null coercion
 */
export function isFalsyForNull(value: unknown): boolean {
  if (value === null) return true;
  if (value === undefined) return true;
  if (value === false) return true;
  if (value === 0) return true;
  if (Object.is(value, -0)) return true;
  if (value === '') return true;
  if (typeof value === 'bigint' && value === 0n) return true;

  // String variations of null/undefined (case-insensitive)
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'null' || normalized === 'undefined') return true;
  }

  // Empty array
  if (Array.isArray(value) && value.length === 0) return true;

  // Empty object
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const keys = Object.keys(value);
    if (keys.length === 0) return true;
  }

  return false;
}
