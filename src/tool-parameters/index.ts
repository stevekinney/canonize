import { z } from 'zod';

import {
  toArray,
  toBoolean,
  toEnum,
  toNumber,
  toNumberArray,
  toString,
} from '../utilities/type-coercion';
import { linkMetadataSchema } from './link-metadata';

/**
 * Generic Tool Parameter Schema Helpers
 *
 * Reusable, permissive schema builders for tool parameter definitions.
 * These wrap LLM coercion utilities to handle malformed inputs gracefully.
 */

/**
 * Creates a schema for boolean parameters with ultra-robust coercion.
 * Handles: true, false, "true", "false", "yes", "no", "on", "off", 1, 0, etc.
 *
 * @param defaultValue - Default boolean value
 * @example
 * const enabledSchema = boolean(true); // defaults to true
 * enabledSchema.parse("yes"); // true
 * enabledSchema.parse("FALSE"); // false
 * enabledSchema.parse(1); // true
 */
export const boolean = (defaultValue: boolean) =>
  z.preprocess((val) => toBoolean(val, defaultValue), z.boolean()).default(defaultValue);

/**
 * Creates a schema for number parameters with ultra-robust coercion.
 * Handles: 42, "42", "42px", "1,234", "1e5", objects, arrays, etc.
 *
 * @param defaultValue - Default number value
 * @param options - Optional constraints (min, max, int)
 * @example
 * const countSchema = number(10, { min: 1, max: 100, int: true });
 * countSchema.parse("42px"); // 42
 * countSchema.parse("1,234"); // 1234
 * countSchema.parse({value: 15}); // 15
 */
export const number = (
  defaultValue: number,
  options?: {
    min?: number;
    max?: number;
    int?: boolean;
  },
) =>
  z
    .preprocess((val) => toNumber(val, defaultValue, options), z.number())
    .default(defaultValue);

/**
 * Creates a schema for string parameters with ultra-robust coercion and trimming.
 * Handles: "hello", 123, true, objects, arrays, etc.
 *
 * @example
 * const nameSchema = string();
 * nameSchema.parse("  hello  "); // "hello"
 * nameSchema.parse(123); // "123"
 * nameSchema.parse({value: "foo"}); // "foo"
 */
export const string = () => z.preprocess(toString, z.string());

/**
 * Creates a schema for CSS selector strings with validation.
 * Trims whitespace and validates non-empty.
 *
 * @example
 * const selectorSchema = selector();
 * selectorSchema.parse("  .class  "); // ".class"
 */
export const selector = () => z.preprocess(toString, z.string().min(1));

/**
 * Creates a schema for container/region CSS selectors with intelligent coercion.
 * Designed to handle common LLM mistakes when specifying page regions to search within.
 *
 * Coercion strategies:
 * - Natural language ("all", "everything", "entire page") → null (entire document)
 * - Programming literals ("null", "undefined", "none") → null
 * - Wildcards ("*") → null (too broad to be useful)
 * - Link selectors ("a", "a[href]", "links") → null (wrong element type)
 * - Descendant combinators ("body a", "main a") → extracts container ("body", "main")
 * - Valid CSS → passes through unchanged
 * - Invalid CSS → passes through (will be caught at runtime)
 *
 * @example
 * containerSelector().parse("main");        // "main" (valid)
 * containerSelector().parse("*");           // null (wildcard)
 * containerSelector().parse("null");        // null (literal)
 * containerSelector().parse("a");           // null (link selector)
 * containerSelector().parse("body a");      // "body" (extracted)
 * containerSelector().parse("all");         // null (natural language)
 */
export const containerSelector = () =>
  z
    .preprocess((val) => {
      if (val === null || val === undefined) return null;

      const str = toString(val).trim();
      if (str === '') return null;

      const normalized = str.toLowerCase();

      // Natural language meaning "entire page" → null
      const naturalLanguagePatterns = [
        'all',
        'everything',
        'everywhere',
        'entire page',
        'whole page',
        'full page',
        'the page',
        'document',
        'page',
        'website',
      ];
      if (naturalLanguagePatterns.includes(normalized)) {
        return null;
      }

      // Programming construct literals → null
      const literalPatterns = ['null', 'undefined', 'none', 'nil', 'false', '0'];
      if (literalPatterns.includes(normalized)) {
        return null;
      }

      // Wildcard selector → null (matches everything, not useful as container)
      if (normalized === '*') {
        return null;
      }

      // Link element selectors → null (trying to select links, not containers)
      if (/^a(\[href\])?$|^links?$|^anchors?$/i.test(normalized)) {
        console.warn(
          `[containerSelector] Invalid selector "${val}" attempts to select link elements. Use null to search entire page or specify a container region like "main" or "#content".`,
        );
        return null;
      }

      // Descendant combinator pattern: "container a" → "container"
      // Matches: "body a", "main a[href]", "div a:not([href=''])", etc.
      const descendantMatch = normalized.match(/^(.+?)\s+a(\[|:|$)/);
      if (descendantMatch && descendantMatch[1]) {
        const container = descendantMatch[1].trim();
        console.warn(
          `[containerSelector] Detected descendant combinator "${val}". Extracting container "${container}". Links are found automatically.`,
        );
        return container;
      }

      // Pass through anything else (assume valid CSS, will be validated at runtime)
      return str;
    }, z.string().nullable())
    .optional();

/**
 * Creates a schema for collection of strings with ultra-flexible input handling.
 *
 * Handles:
 * - Arrays: ["foo", "bar"]
 * - Comma-separated: "foo,bar,baz"
 * - Semicolon-separated: "foo;bar;baz"
 * - Pipe-separated: "foo|bar|baz"
 * - Newline-separated: "foo\nbar\nbaz"
 * - Single values: wraps in array
 * - Empty values: filters out
 *
 * @param defaultValues - Default array values (defaults to empty array)
 * @example
 * const tagsSchema = collection('default', 'tags');
 * tagsSchema.parse("foo,bar"); // ['foo', 'bar']
 * tagsSchema.parse("foo;bar"); // ['foo', 'bar']
 * tagsSchema.parse("foo"); // ['foo']
 * tagsSchema.parse(null); // ['default', 'tags']
 */
export const collection = (...defaultValues: string[]) =>
  z
    .preprocess((val) => {
      const arr = toArray(val);
      return arr.map((item) => toString(item));
    }, z.array(z.string()))
    .default(defaultValues);

/**
 * Creates a schema for collection of numbers with ultra-flexible input handling.
 *
 * Handles:
 * - Arrays: [1, 2, 3]
 * - Comma-separated: "1,2,3"
 * - Semicolon-separated: "1;2;3"
 * - Pipe-separated: "1|2|3"
 * - Single values: wraps in array
 * - Strings with units: "42px,100%,5" → [42, 100, 5]
 *
 * @param options - Optional constraints (min, max, int)
 * @example
 * const idsSchema = numbers({ int: true, min: 0 });
 * idsSchema.parse("1,2,3"); // [1, 2, 3]
 * idsSchema.parse([1, "2", 3]); // [1, 2, 3]
 * idsSchema.parse("42"); // [42]
 */
export const numbers = (options?: { min?: number; max?: number; int?: boolean }) =>
  z
    .preprocess((val) => {
      if (val === null || val === undefined) return [];
      const arr = toNumberArray(val);
      // Apply constraints to each number if options provided
      if (!options) return arr;
      return arr.map((n) => {
        let result = n;
        if (options.min !== undefined && result < options.min) result = options.min;
        if (options.max !== undefined && result > options.max) result = options.max;
        if (options.int) result = Math.round(result);
        return result;
      });
    }, z.array(z.number()))
    .default([]);

/**
 * Creates a schema for enum/literal string values with fuzzy matching.
 * Handles case-insensitive, partial, and fuzzy matches.
 *
 * @param values - Allowed string literals
 * @param defaultValue - Default value (optional)
 * @example
 * const sortSchema = choices(['date', 'name', 'size'], 'date');
 * sortSchema.parse('Date'); // 'date' (case-insensitive)
 * sortSchema.parse('nam'); // 'name' (prefix match)
 * sortSchema.parse('date_desc'); // 'date' (contains match)
 */
export const choices = <T extends string>(
  values: readonly [T, ...T[]],
  defaultValue?: T,
) => {
  const schema = z.preprocess((val) => toEnum(val, values, defaultValue), z.enum(values));
  return defaultValue !== undefined ? schema.default(defaultValue) : schema;
};

/**
 * Creates a schema for count/statistic values in tool results.
 * Ultra-robust number coercion with no default value.
 *
 * @example
 * results: z.object({
 *   totalFound: count(),
 *   filtered: count(),
 * })
 */
export const count = () => z.preprocess((val) => toNumber(val, 0), z.number());

/**
 * Creates a schema for URL parameters with ultra-robust string coercion.
 * Validates URL format while remaining permissive.
 *
 * @example
 * const schema = url();
 * schema.parse("https://example.com"); // "https://example.com"
 * schema.parse("  /path  "); // "/path"
 */
export const url = () =>
  z.preprocess((val) => {
    const str = toString(val);
    // Remove common wrapping characters (quotes, brackets, etc.)
    return str.replace(/^["'<[({]+|[\])"'>}]+$/g, '').trim();
  }, z.string().min(1));

/**
 * Standard export format parameter (markdown, csv, json).
 * Provides fuzzy matching and defaults to 'markdown'.
 *
 * @param options - Configuration options
 * @param options.defaultValue - Default format (defaults to 'markdown')
 * @param options.includeJson - Whether to include json option (default true)
 * @example
 * exportFormat() // markdown|csv|json, defaults to markdown
 * exportFormat({ includeJson: false }) // markdown|csv only
 * exportFormat({ defaultValue: 'csv' }) // defaults to csv
 */
export const exportFormat = (options?: {
  defaultValue?: 'markdown' | 'csv' | 'json';
  includeJson?: boolean;
}) => {
  const formats =
    options?.includeJson === false
      ? (['markdown', 'csv'] as const)
      : (['markdown', 'csv', 'json'] as const);

  return choices(formats, options?.defaultValue ?? 'markdown');
};

/**
 * Image format parameter for screenshots and image captures.
 * Provides fuzzy matching and defaults to 'png'.
 *
 * @param defaultValue - Default format ('jpeg' or 'png')
 * @example
 * imageFormat() // defaults to 'png'
 * imageFormat('jpeg') // defaults to 'jpeg'
 */
export const imageFormat = (defaultValue: 'jpeg' | 'png' = 'png') =>
  choices(['jpeg', 'png'], defaultValue);

/**
 * Creates a schema for link metadata arrays used in tools that work with URLs.
 * Accepts arrays of link objects with title and url properties.
 *
 * @example
 * const schema = links();
 * schema.parse([{ title: 'Example', url: 'https://example.com' }]);
 */
export const links = () => z.array(linkMetadataSchema).default([]);
