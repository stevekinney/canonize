import { describe,expect, it } from 'bun:test';

import { canBeCircular, CircularTracker, throwCircular } from '../../src/utilities/circular';

describe('CircularTracker', () => {
  it('tracks objects', () => {
    const tracker = new CircularTracker();
    const obj = { a: 1 };

    expect(tracker.has(obj)).toBe(false);
    tracker.add(obj);
    expect(tracker.has(obj)).toBe(true);
  });

  it('tracks multiple objects', () => {
    const tracker = new CircularTracker();
    const obj1 = { a: 1 };
    const obj2 = { b: 2 };

    tracker.add(obj1);
    tracker.add(obj2);

    expect(tracker.has(obj1)).toBe(true);
    expect(tracker.has(obj2)).toBe(true);
  });

  it('does not confuse different objects', () => {
    const tracker = new CircularTracker();
    const obj1 = { a: 1 };
    const obj2 = { a: 1 }; // Different object, same content

    tracker.add(obj1);

    expect(tracker.has(obj1)).toBe(true);
    expect(tracker.has(obj2)).toBe(false);
  });

  it('tracks arrays', () => {
    const tracker = new CircularTracker();
    const arr = [1, 2, 3];

    expect(tracker.has(arr)).toBe(false);
    tracker.add(arr);
    expect(tracker.has(arr)).toBe(true);
  });

  it('tracks Maps', () => {
    const tracker = new CircularTracker();
    const map = new Map();

    expect(tracker.has(map)).toBe(false);
    tracker.add(map);
    expect(tracker.has(map)).toBe(true);
  });

  it('tracks Sets', () => {
    const tracker = new CircularTracker();
    const set = new Set();

    expect(tracker.has(set)).toBe(false);
    tracker.add(set);
    expect(tracker.has(set)).toBe(true);
  });

  describe('child()', () => {
    it('creates a new child tracker', () => {
      const parent = new CircularTracker();
      const child = parent.child();

      expect(child).toBeInstanceOf(CircularTracker);
      expect(child).not.toBe(parent);
    });

    it('child tracker is independent', () => {
      const parent = new CircularTracker();
      const obj1 = { a: 1 };
      const obj2 = { b: 2 };

      parent.add(obj1);
      const child = parent.child();
      child.add(obj2);

      expect(parent.has(obj1)).toBe(true);
      expect(parent.has(obj2)).toBe(false);
      expect(child.has(obj2)).toBe(true);
    });
  });
});

describe('canBeCircular', () => {
  it('returns true for objects', () => {
    expect(canBeCircular({})).toBe(true);
    expect(canBeCircular({ a: 1 })).toBe(true);
  });

  it('returns true for arrays', () => {
    expect(canBeCircular([])).toBe(true);
    expect(canBeCircular([1, 2, 3])).toBe(true);
  });

  it('returns true for Map', () => {
    expect(canBeCircular(new Map())).toBe(true);
  });

  it('returns true for Set', () => {
    expect(canBeCircular(new Set())).toBe(true);
  });

  it('returns true for Date', () => {
    expect(canBeCircular(new Date())).toBe(true);
  });

  it('returns false for null', () => {
    expect(canBeCircular(null)).toBe(false);
  });

  it('returns false for primitives', () => {
    expect(canBeCircular(42)).toBe(false);
    expect(canBeCircular('string')).toBe(false);
    expect(canBeCircular(true)).toBe(false);
    expect(canBeCircular(undefined)).toBe(false);
    expect(canBeCircular(Symbol('test'))).toBe(false);
    expect(canBeCircular(42n)).toBe(false);
  });
});

describe('throwCircular', () => {
  it('throws error with circular reference message', () => {
    expect(() => throwCircular()).toThrow('Circular reference detected');
  });

  it('throws Error instance', () => {
    try {
      throwCircular();
    } catch (e) {
      expect(e).toBeInstanceOf(Error);
      expect((e as Error).message).toBe('Circular reference detected');
    }
  });
});
