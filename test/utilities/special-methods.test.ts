import { describe,expect, it } from 'bun:test';

import {
  extractDateValue,
  extractPrimitiveValue,
  hasSpecialMethod,
} from '../../src/utilities/special-methods';

describe('extractPrimitiveValue', () => {
  it('returns primitives unchanged', () => {
    expect(extractPrimitiveValue(42)).toBe(42);
    expect(extractPrimitiveValue('hello')).toBe('hello');
    expect(extractPrimitiveValue(true)).toBe(true);
    expect(extractPrimitiveValue(null)).toBe(null);
    expect(extractPrimitiveValue(undefined)).toBe(undefined);
  });

  describe('Date objects', () => {
    it('uses toJSON for Date objects', () => {
      const date = new Date('2024-01-15T10:30:00.000Z');
      expect(extractPrimitiveValue(date)).toBe('2024-01-15T10:30:00.000Z');
    });

    it('handles Date with toJSON that throws', () => {
      const date = new Date('2024-01-15');
      Object.defineProperty(date, 'toJSON', {
        value: () => {
          throw new Error('toJSON error');
        },
      });
      // Should fall through to Symbol.toPrimitive or other methods
      const result = extractPrimitiveValue(date);
      expect(typeof result).toBe('string');
    });
  });

  describe('Symbol.toPrimitive', () => {
    it('uses Symbol.toPrimitive with default hint', () => {
      const obj = {
        [Symbol.toPrimitive](hint: string) {
          return `primitive-${hint}`;
        },
      };
      expect(extractPrimitiveValue(obj)).toBe('primitive-default');
    });

    it('uses Symbol.toPrimitive with string hint', () => {
      const obj = {
        [Symbol.toPrimitive](hint: string) {
          return `primitive-${hint}`;
        },
      };
      expect(extractPrimitiveValue(obj, 'string')).toBe('primitive-string');
    });

    it('uses Symbol.toPrimitive with number hint', () => {
      const obj = {
        [Symbol.toPrimitive](hint: string) {
          return `primitive-${hint}`;
        },
      };
      expect(extractPrimitiveValue(obj, 'number')).toBe('primitive-number');
    });

    it('handles Symbol.toPrimitive that throws', () => {
      const obj = {
        [Symbol.toPrimitive]() {
          throw new Error('toPrimitive error');
        },
        toJSON() {
          return 'fallback';
        },
      };
      expect(extractPrimitiveValue(obj)).toBe('fallback');
    });
  });

  describe('toJSON', () => {
    it('uses toJSON when available', () => {
      const obj = {
        toJSON() {
          return { converted: true };
        },
      };
      expect(extractPrimitiveValue(obj)).toEqual({ converted: true });
    });

    it('handles toJSON that throws', () => {
      const obj = {
        toJSON() {
          throw new Error('toJSON error');
        },
        valueOf() {
          return 42;
        },
      };
      expect(extractPrimitiveValue(obj)).toBe(42);
    });
  });

  describe('toString', () => {
    it('uses toString for string hint', () => {
      const obj = {
        toString() {
          return 'custom string';
        },
      };
      expect(extractPrimitiveValue(obj, 'string')).toBe('custom string');
    });

    it('skips default [object Object] toString', () => {
      const obj = {};
      // Should not return '[object Object]'
      expect(extractPrimitiveValue(obj, 'string')).toBe(obj);
    });

    it('uses toString as fallback for non-string hint', () => {
      const obj = {
        toString() {
          return 'fallback string';
        },
      };
      expect(extractPrimitiveValue(obj)).toBe('fallback string');
    });
  });

  describe('valueOf', () => {
    it('uses valueOf when it returns a primitive', () => {
      const obj = {
        valueOf() {
          return 42;
        },
      };
      expect(extractPrimitiveValue(obj)).toBe(42);
    });

    it('skips valueOf when it returns the object itself', () => {
      const obj = {
        valueOf() {
          return obj;
        },
      };
      // Should return the original object
      expect(extractPrimitiveValue(obj)).toBe(obj);
    });

    it('uses valueOf that returns string', () => {
      const obj = {
        valueOf() {
          return 'value';
        },
      };
      expect(extractPrimitiveValue(obj)).toBe('value');
    });
  });

  describe('priority order', () => {
    it('prefers Symbol.toPrimitive over toJSON', () => {
      const obj = {
        [Symbol.toPrimitive]() {
          return 'toPrimitive';
        },
        toJSON() {
          return 'toJSON';
        },
      };
      expect(extractPrimitiveValue(obj)).toBe('toPrimitive');
    });

    it('prefers toJSON over toString', () => {
      const obj = {
        toJSON() {
          return 'toJSON';
        },
        toString() {
          return 'toString';
        },
      };
      expect(extractPrimitiveValue(obj)).toBe('toJSON');
    });

    it('prefers toString over valueOf for string hint', () => {
      const obj = {
        toString() {
          return 'toString';
        },
        valueOf() {
          return 'valueOf';
        },
      };
      expect(extractPrimitiveValue(obj, 'string')).toBe('toString');
    });

    it('uses valueOf when toString is not suitable for string hint', () => {
      const obj = {
        toString() {
          return '[object Object]';
        },
        valueOf() {
          return 42;
        },
      };
      expect(extractPrimitiveValue(obj, 'string')).toBe(42);
    });
  });

  it('returns object unchanged when no methods work', () => {
    const obj = { plain: 'object' };
    expect(extractPrimitiveValue(obj)).toBe(obj);
  });
});

describe('hasSpecialMethod', () => {
  it('returns true when method exists and is a function', () => {
    const obj = {
      myMethod() {
        return 'test';
      },
    };
    expect(hasSpecialMethod(obj, 'myMethod')).toBe(true);
  });

  it('returns false when method does not exist', () => {
    const obj = {};
    expect(hasSpecialMethod(obj, 'nonexistent')).toBe(false);
  });

  it('returns false when property is not a function', () => {
    const obj = {
      notAFunction: 'string',
    };
    expect(hasSpecialMethod(obj, 'notAFunction')).toBe(false);
  });

  it('returns false for primitives', () => {
    expect(hasSpecialMethod(42, 'toString')).toBe(false);
    expect(hasSpecialMethod('hello', 'toString')).toBe(false);
    expect(hasSpecialMethod(true, 'valueOf')).toBe(false);
  });

  it('returns false for null', () => {
    expect(hasSpecialMethod(null, 'toString')).toBe(false);
  });

  it('returns false for undefined', () => {
    expect(hasSpecialMethod(undefined, 'toString')).toBe(false);
  });

  it('detects toJSON method', () => {
    const obj = {
      toJSON() {
        return 'json';
      },
    };
    expect(hasSpecialMethod(obj, 'toJSON')).toBe(true);
  });

  it('detects Symbol methods by string key', () => {
    const obj = {
      [Symbol.toPrimitive]() {
        return 'primitive';
      },
    };
    expect(hasSpecialMethod(obj, Symbol.toPrimitive as any)).toBe(true);
  });
});

describe('extractDateValue', () => {
  it('returns Date unchanged', () => {
    const date = new Date('2024-01-15');
    expect(extractDateValue(date)).toBe(date);
  });

  it('returns null for primitives', () => {
    expect(extractDateValue(42)).toBe(null);
    expect(extractDateValue('2024-01-15')).toBe(null);
    expect(extractDateValue(true)).toBe(null);
  });

  it('returns null for null', () => {
    expect(extractDateValue(null)).toBe(null);
  });

  describe('getTime method', () => {
    it('uses getTime to create Date', () => {
      const obj = {
        getTime() {
          return 1705305000000; // 2024-01-15T07:30:00.000Z
        },
      };
      const result = extractDateValue(obj);
      expect(result).toBeInstanceOf(Date);
      expect(result?.getTime()).toBe(1705305000000);
    });

    it('returns null when getTime returns NaN', () => {
      const obj = {
        getTime() {
          return NaN;
        },
      };
      expect(extractDateValue(obj)).toBe(null);
    });

    it('returns null when getTime returns non-number', () => {
      const obj = {
        getTime() {
          return 'not a number';
        },
      };
      expect(extractDateValue(obj)).toBe(null);
    });

    it('handles getTime that throws', () => {
      const obj = {
        getTime() {
          throw new Error('getTime error');
        },
        toISOString() {
          return '2024-01-15T10:30:00.000Z';
        },
      };
      const result = extractDateValue(obj);
      expect(result).toBeInstanceOf(Date);
    });
  });

  describe('toISOString method', () => {
    it('uses toISOString to create Date', () => {
      const obj = {
        toISOString() {
          return '2024-01-15T10:30:00.000Z';
        },
      };
      const result = extractDateValue(obj);
      expect(result).toBeInstanceOf(Date);
      expect(result?.toISOString()).toBe('2024-01-15T10:30:00.000Z');
    });

    it('returns null when toISOString returns invalid date string', () => {
      const obj = {
        toISOString() {
          return 'invalid date';
        },
      };
      expect(extractDateValue(obj)).toBe(null);
    });

    it('handles toISOString that throws', () => {
      const obj = {
        toISOString() {
          throw new Error('toISOString error');
        },
      };
      expect(extractDateValue(obj)).toBe(null);
    });
  });

  describe('priority order', () => {
    it('prefers getTime over toISOString', () => {
      const obj = {
        getTime() {
          return 1705305000000;
        },
        toISOString() {
          return '2024-12-25T00:00:00.000Z';
        },
      };
      const result = extractDateValue(obj);
      expect(result?.getTime()).toBe(1705305000000);
    });

    it('falls back to toISOString when getTime fails', () => {
      const obj = {
        getTime() {
          return NaN;
        },
        toISOString() {
          return '2024-01-15T10:30:00.000Z';
        },
      };
      const result = extractDateValue(obj);
      expect(result?.toISOString()).toBe('2024-01-15T10:30:00.000Z');
    });
  });

  it('returns null for plain objects without date methods', () => {
    const obj = { plain: 'object' };
    expect(extractDateValue(obj)).toBe(null);
  });
});
