const COMMON_LIST_DELIMITERS = /[,;|]/;

const TRUTHY_STRINGS = new Set(['true', 'yes', 'y', 'on', '1', 'enable', 'enabled']);
const FALSY_STRINGS = new Set([
  'false',
  'no',
  'n',
  'off',
  '0',
  'disable',
  'disabled',
  'null',
  'undefined',
  '',
]);

export function toString(value: unknown, fallbackOrCtx?: string | unknown): string {
  const fallback = typeof fallbackOrCtx === 'string' ? fallbackOrCtx : '';
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return fallback;
  if (
    typeof value === 'number' ||
    typeof value === 'bigint' ||
    typeof value === 'boolean'
  ) {
    return String(value);
  }
  if (typeof value === 'symbol') return value.description ?? fallback;
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isNaN(time) ? fallback : value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map((entry) => toString(entry, fallback)).join(',');
  }
  if (typeof value === 'function') return value.name || 'function';
  if (typeof value === 'object') {
    if (typeof (value as { toString?: () => string }).toString === 'function') {
      const str = (value as { toString: () => string }).toString();
      if (str !== '[object Object]') return str;
    }
    try {
      return JSON.stringify(value);
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export function toBoolean(value: unknown, defaultValue = false): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0 && !Number.isNaN(value);
  if (typeof value === 'bigint') return value !== 0n;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (TRUTHY_STRINGS.has(normalized)) return true;
    if (FALSY_STRINGS.has(normalized)) return false;
    const parsed = Number.parseFloat(normalized.replace(/,/g, ''));
    if (!Number.isNaN(parsed)) return parsed !== 0;
    return defaultValue;
  }
  if (Array.isArray(value) || value instanceof Set || value instanceof Map) {
    return (value as { size?: number; length?: number }).size
      ? (value as Set<unknown> | Map<unknown, unknown>).size > 0
      : (value as unknown[]).length > 0;
  }
  if (value && typeof value === 'object') return true;
  return defaultValue;
}

export function toNumber(
  value: unknown,
  defaultValue = 0,
  options?: { min?: number; max?: number; int?: boolean },
): number {
  const normalize = (n: number): number => {
    let result = Number.isFinite(n) ? n : defaultValue;
    if (options?.min !== undefined && result < options.min) result = options.min;
    if (options?.max !== undefined && result > options.max) result = options.max;
    if (options?.int) result = Math[result >= 0 ? 'floor' : 'ceil'](result);
    return result;
  };

  if (typeof value === 'number') return normalize(value);
  if (typeof value === 'bigint') return normalize(Number(value));
  if (typeof value === 'boolean') return normalize(value ? 1 : 0);
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') return normalize(defaultValue);
    const normalized = trimmed.replace(/,/g, '');
    const match = normalized.match(/-?\d*\.?\d+(?:e-?\d+)?/i);
    if (match) {
      const num = Number.parseFloat(match[0]);
      return normalize(num);
    }
    return normalize(defaultValue);
  }
  if (Array.isArray(value)) {
    return normalize(toNumber(value[0], defaultValue, options));
  }
  if (value instanceof Date) {
    return normalize(value.getTime());
  }
  if (value && typeof value === 'object') {
    const primitive =
      (value as { value?: unknown }).value ??
      (value as { default?: unknown }).default ??
      (value as Record<string, unknown>)[0];
    if (primitive !== undefined) {
      return normalize(toNumber(primitive, defaultValue, options));
    }
    return normalize(Number.parseFloat(toString(value)));
  }
  return normalize(defaultValue);
}

export function toArray(value: unknown): unknown[] {
  if (value === null || value === undefined) return [];
  if (Array.isArray(value)) return value;
  if (value instanceof Set || value instanceof Map) {
    return Array.from(value.values());
  }
  if (ArrayBuffer.isView(value)) {
    return Array.from(value as unknown as Iterable<unknown>);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed;
      if (typeof parsed === 'object' && parsed !== null) return Object.values(parsed);
    } catch {
      // Ignore JSON parse errors and fall back to delimiter-based splitting.
    }
    if (trimmed.includes('\n')) {
      return trimmed
        .split('\n')
        .map((part) => part.trim())
        .filter(Boolean);
    }
    if (COMMON_LIST_DELIMITERS.test(trimmed)) {
      return trimmed
        .split(COMMON_LIST_DELIMITERS)
        .map((part) => part.trim())
        .filter(Boolean);
    }
    return [trimmed];
  }
  if (typeof value === 'object' && Symbol.iterator in value) {
    return Array.from(value as Iterable<unknown>);
  }
  if (typeof value === 'object') {
    return Object.values(value as Record<string, unknown>);
  }
  return [value];
}

export function toNumberArray(value: unknown): number[] {
  const arr = toArray(value);
  return arr
    .map((entry) => toNumber(entry, Number.NaN))
    .filter((num) => Number.isFinite(num));
}

export function toEnum<T extends string>(
  value: unknown,
  values: readonly T[],
  defaultValue?: T,
): T {
  if (!values.length) throw new Error('values must contain at least one option');
  const fallback = (defaultValue ?? values[0])!;
  if (value === null || value === undefined) return fallback;

  const raw = toString(value).trim();
  if (!raw) return fallback;

  if (values.includes(raw as T)) return raw as T;

  const lowerValues = values.map((v) => v.toLowerCase());
  const normalized = raw.toLowerCase();

  const exactIdx = lowerValues.findIndex((v) => v === normalized);
  if (exactIdx !== -1) return values[exactIdx]!;

  const prefixIdx = lowerValues.findIndex((v) => v.startsWith(normalized));
  if (prefixIdx !== -1) return values[prefixIdx]!;

  const substringIdx = lowerValues.findIndex(
    (v) => normalized.startsWith(v) || normalized.includes(v) || v.includes(normalized),
  );
  if (substringIdx !== -1) return values[substringIdx]!;

  return fallback;
}
