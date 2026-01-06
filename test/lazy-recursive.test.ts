import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// Simple recursive type
const Category = z.object({
  name: z.string(),
  get subcategories() {
    return z.array(Category);
  },
});

it('correctly parses recursive category', () => {
  const schema = canonize(Category);
  expect(
    schema.parse({
      name: 'Electronics',
      subcategories: [
        { name: 'Phones', subcategories: [] },
        { name: 'Laptops', subcategories: [] },
      ],
    }),
  ).toEqual({
    name: 'Electronics',
    subcategories: [
      { name: 'Phones', subcategories: [] },
      { name: 'Laptops', subcategories: [] },
    ],
  });
});

it('correctly coerces in recursive structure', () => {
  const schema = canonize(Category);
  expect(
    schema.parse({
      name: 123,
      subcategories: [{ name: 456, subcategories: [] }],
    }),
  ).toEqual({
    name: '123',
    subcategories: [{ name: '456', subcategories: [] }],
  });
});

it('correctly parses deeply nested recursive structure', () => {
  const schema = canonize(Category);
  expect(
    schema.parse({
      name: 'Root',
      subcategories: [
        {
          name: 'Level 1',
          subcategories: [
            {
              name: 'Level 2',
              subcategories: [{ name: 'Level 3', subcategories: [] }],
            },
          ],
        },
      ],
    }),
  ).toEqual({
    name: 'Root',
    subcategories: [
      {
        name: 'Level 1',
        subcategories: [
          {
            name: 'Level 2',
            subcategories: [{ name: 'Level 3', subcategories: [] }],
          },
        ],
      },
    ],
  });
});

// Mutually recursive types
const User = z.object({
  name: z.string(),
  get posts() {
    return z.array(Post);
  },
});

const Post = z.object({
  title: z.string(),
  get author() {
    return User;
  },
});

it('correctly parses mutually recursive types', () => {
  const userSchema = canonize(User);
  expect(
    userSchema.parse({
      name: 'Alice',
      posts: [
        {
          title: 'First Post',
          author: { name: 'Alice', posts: [] },
        },
      ],
    }),
  ).toEqual({
    name: 'Alice',
    posts: [
      {
        title: 'First Post',
        author: { name: 'Alice', posts: [] },
      },
    ],
  });
});

it('correctly coerces in mutually recursive types', () => {
  const userSchema = canonize(User);
  expect(
    userSchema.parse({
      name: 123,
      posts: [
        {
          title: 456,
          author: { name: 789, posts: [] },
        },
      ],
    }),
  ).toEqual({
    name: '123',
    posts: [
      {
        title: '456',
        author: { name: '789', posts: [] },
      },
    ],
  });
});

// Recursive with nullable
const NullableCategory = z.object({
  name: z.string(),
  get parent() {
    return z.nullable(NullableCategory);
  },
});

it('correctly parses recursive with nullable', () => {
  const schema = canonize(NullableCategory);
  expect(
    schema.parse({
      name: 'Child',
      parent: {
        name: 'Parent',
        parent: null,
      },
    }),
  ).toEqual({
    name: 'Child',
    parent: {
      name: 'Parent',
      parent: null,
    },
  });
});

it('correctly coerces empty string to null in recursive', () => {
  const schema = canonize(NullableCategory);
  expect(
    schema.parse({
      name: 'Child',
      parent: '',
    }),
  ).toEqual({
    name: 'Child',
    parent: null,
  });
});

// Recursive array type
const NestedArray: z.ZodType<any> = z.lazy(() => z.union([z.number(), z.array(NestedArray)]));

it('correctly parses recursive array', () => {
  const schema = canonize(NestedArray);
  expect(schema.parse([1, [2, 3], [[4, 5]]])).toEqual([1, [2, 3], [[4, 5]]]);
});

it('correctly coerces in recursive array', () => {
  const schema = canonize(NestedArray);
  expect(schema.parse(['1', ['2', '3']])).toEqual([1, [2, 3]]);
});

// Tree structure
const TreeNode = z.object({
  value: z.number(),
  get left() {
    return z.optional(TreeNode);
  },
  get right() {
    return z.optional(TreeNode);
  },
});

it('correctly parses binary tree', () => {
  const schema = canonize(TreeNode);
  expect(
    schema.parse({
      value: 10,
      left: { value: 5, left: undefined, right: undefined },
      right: { value: 15, left: undefined, right: undefined },
    }),
  ).toEqual({
    value: 10,
    left: { value: 5, left: undefined, right: undefined },
    right: { value: 15, left: undefined, right: undefined },
  });
});

it('correctly coerces in binary tree', () => {
  const schema = canonize(TreeNode);
  expect(
    schema.parse({
      value: '10',
      left: { value: '5' },
      right: { value: '15' },
    }),
  ).toEqual({
    value: 10,
    left: { value: 5, left: undefined, right: undefined },
    right: { value: 15, left: undefined, right: undefined },
  });
});

// Linked list
const LinkedListNode = z.object({
  value: z.string(),
  get next() {
    return z.nullable(LinkedListNode);
  },
});

it('correctly parses linked list', () => {
  const schema = canonize(LinkedListNode);
  expect(
    schema.parse({
      value: 'first',
      next: {
        value: 'second',
        next: {
          value: 'third',
          next: null,
        },
      },
    }),
  ).toEqual({
    value: 'first',
    next: {
      value: 'second',
      next: {
        value: 'third',
        next: null,
      },
    },
  });
});

it('correctly coerces in linked list', () => {
  const schema = canonize(LinkedListNode);
  expect(
    schema.parse({
      value: 123,
      next: {
        value: 456,
        next: null,
      },
    }),
  ).toEqual({
    value: '123',
    next: {
      value: '456',
      next: null,
    },
  });
});

// Recursive with multiple properties
const FileSystem = z.object({
  name: z.string(),
  type: z.enum(['file', 'directory']),
  get children() {
    return z.optional(z.array(FileSystem));
  },
});

it('correctly parses file system', () => {
  const schema = canonize(FileSystem);
  expect(
    schema.parse({
      name: 'root',
      type: 'directory',
      children: [
        { name: 'file1.txt', type: 'file', children: undefined },
        {
          name: 'subdir',
          type: 'directory',
          children: [{ name: 'file2.txt', type: 'file', children: undefined }],
        },
      ],
    }),
  ).toEqual({
    name: 'root',
    type: 'directory',
    children: [
      { name: 'file1.txt', type: 'file', children: undefined },
      {
        name: 'subdir',
        type: 'directory',
        children: [{ name: 'file2.txt', type: 'file', children: undefined }],
      },
    ],
  });
});

it('correctly coerces enum and names in file system', () => {
  const schema = canonize(FileSystem);
  expect(
    schema.parse({
      name: 123,
      type: 'FILE',
      children: undefined,
    }),
  ).toEqual({
    name: '123',
    type: 'file',
    children: undefined,
  });
});

// JSON type (recursive union)
const JsonValue: z.ZodType<any> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(JsonValue),
    z.record(z.string(), JsonValue),
  ]),
);

it('correctly parses JSON value', () => {
  const schema = canonize(JsonValue);
  expect(
    schema.parse({
      name: 'test',
      count: 42,
      active: true,
      tags: ['a', 'b', 'c'],
      nested: { key: 'value' },
    }),
  ).toEqual({
    name: 'test',
    count: 42,
    active: true,
    tags: ['a', 'b', 'c'],
    nested: { key: 'value' },
  });
});

it('correctly coerces in JSON value', () => {
  const schema = canonize(JsonValue);
  expect(
    schema.parse({
      count: '42',
      active: 'yes',
      tags: '1,2,3',
    }),
  ).toEqual({
    count: '42', // String comes first in union, so stays as string
    active: true,
    tags: ['1', '2', '3'],
  });
});
