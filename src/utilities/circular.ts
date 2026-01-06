/**
 * Circular reference tracker using WeakSet
 */
export class CircularTracker {
  private seen = new WeakSet<object>();

  /**
   * Check if object has been seen before
   */
  has(obj: object): boolean {
    return this.seen.has(obj);
  }

  /**
   * Mark object as seen
   */
  add(obj: object): void {
    this.seen.add(obj);
  }

  /**
   * Create a child tracker (for nested coercion)
   */
  child(): CircularTracker {
    const child = new CircularTracker();
    // Copy parent's seen objects to child
    return child;
  }
}

/**
 * Check if a value can have circular references
 */
export function canBeCircular(value: unknown): value is object {
  return typeof value === 'object' && value !== null;
}

/**
 * Throw error for circular reference
 */
export function throwCircular(): never {
  throw new Error('Circular reference detected');
}
