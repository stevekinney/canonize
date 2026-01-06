import { expect, it } from 'bun:test';
import * as z from 'zod';

import { canonize } from '../src/index.js';

// Basic discriminated union
const Result = z.discriminatedUnion('status', [
  z.object({ status: z.literal('success'), data: z.string() }),
  z.object({ status: z.literal('error'), message: z.string() }),
]);

it('correctly parses success result', () => {
  const schema = canonize(Result);
  expect(schema.parse({ status: 'success', data: 'hello' })).toEqual({
    status: 'success',
    data: 'hello',
  });
});

it('correctly parses error result', () => {
  const schema = canonize(Result);
  expect(schema.parse({ status: 'error', message: 'failed' })).toEqual({
    status: 'error',
    message: 'failed',
  });
});

it('correctly coerces discriminator to lowercase', () => {
  const schema = canonize(Result);
  expect(schema.parse({ status: 'SUCCESS', data: 'hello' })).toEqual({
    status: 'success',
    data: 'hello',
  });
});

it('correctly coerces properties based on discriminator', () => {
  const schema = canonize(Result);
  expect(schema.parse({ status: 'success', data: 123 })).toEqual({
    status: 'success',
    data: '123',
  });
});

it('correctly coerces error properties', () => {
  const schema = canonize(Result);
  expect(schema.parse({ status: 'error', message: 404 })).toEqual({
    status: 'error',
    message: '404',
  });
});

it('throws on invalid discriminator value', () => {
  const schema = canonize(Result);
  expect(() => schema.parse({ status: 'pending' })).toThrow();
});

it('throws on non-object input for discriminated union', () => {
  const schema = canonize(Result);
  expect(() => schema.parse('success' as any)).toThrow();
});

// Three-way discriminated union
const Shape = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('circle'), radius: z.number() }),
  z.object({ kind: z.literal('square'), side: z.number() }),
  z.object({ kind: z.literal('rectangle'), width: z.number(), height: z.number() }),
]);

it('correctly parses circle', () => {
  const schema = canonize(Shape);
  expect(schema.parse({ kind: 'circle', radius: 5 })).toEqual({
    kind: 'circle',
    radius: 5,
  });
});

it('correctly parses square', () => {
  const schema = canonize(Shape);
  expect(schema.parse({ kind: 'square', side: 10 })).toEqual({
    kind: 'square',
    side: 10,
  });
});

it('correctly parses rectangle', () => {
  const schema = canonize(Shape);
  expect(schema.parse({ kind: 'rectangle', width: 10, height: 20 })).toEqual({
    kind: 'rectangle',
    width: 10,
    height: 20,
  });
});

it('correctly coerces based on discriminator', () => {
  const schema = canonize(Shape);
  expect(schema.parse({ kind: 'CIRCLE', radius: '5' })).toEqual({
    kind: 'circle',
    radius: 5,
  });
});

it('correctly coerces rectangle dimensions', () => {
  const schema = canonize(Shape);
  expect(schema.parse({ kind: 'rectangle', width: '10', height: '20' })).toEqual({
    kind: 'rectangle',
    width: 10,
    height: 20,
  });
});

// Numeric discriminator
const HttpResponse = z.discriminatedUnion('code', [
  z.object({ code: z.literal(200), body: z.string() }),
  z.object({ code: z.literal(404), error: z.string() }),
  z.object({ code: z.literal(500), error: z.string(), stack: z.string() }),
]);

it('correctly parses with numeric discriminator', () => {
  const schema = canonize(HttpResponse);
  expect(schema.parse({ code: 200, body: 'OK' })).toEqual({
    code: 200,
    body: 'OK',
  });
});

it('correctly coerces string to numeric discriminator', () => {
  const schema = canonize(HttpResponse);
  expect(schema.parse({ code: '404', error: 'Not Found' })).toEqual({
    code: 404,
    error: 'Not Found',
  });
});

it('correctly handles 500 error with stack', () => {
  const schema = canonize(HttpResponse);
  expect(
    schema.parse({
      code: 500,
      error: 'Internal Error',
      stack: 'at line 1',
    }),
  ).toEqual({
    code: 500,
    error: 'Internal Error',
    stack: 'at line 1',
  });
});

// Discriminated union with different error types
const DetailedResult = z.discriminatedUnion('type', [
  z.object({ type: z.literal('success'), data: z.string() }),
  z.object({
    type: z.literal('client_error'),
    message: z.string(),
    code: z.literal(400),
  }),
  z.object({ type: z.literal('auth_error'), message: z.string(), code: z.literal(401) }),
  z.object({
    type: z.literal('server_error'),
    message: z.string(),
    code: z.literal(500),
  }),
]);

it('correctly parses nested discriminated union - success', () => {
  const schema = canonize(DetailedResult);
  expect(schema.parse({ type: 'success', data: 'OK' })).toEqual({
    type: 'success',
    data: 'OK',
  });
});

it('correctly parses nested discriminated union - error with code', () => {
  const schema = canonize(DetailedResult);
  expect(
    schema.parse({
      type: 'client_error',
      message: 'Bad Request',
      code: 400,
    }),
  ).toEqual({
    type: 'client_error',
    message: 'Bad Request',
    code: 400,
  });
});

it('correctly coerces in nested discriminated union', () => {
  const schema = canonize(DetailedResult);
  expect(
    schema.parse({
      type: 'AUTH_ERROR',
      message: 404,
      code: '401',
    }),
  ).toEqual({
    type: 'auth_error',
    message: '404',
    code: 401,
  });
});

// Discriminated union with complex types
const Event = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('click'),
    x: z.number(),
    y: z.number(),
    button: z.enum(['left', 'right', 'middle']),
  }),
  z.object({
    type: z.literal('keypress'),
    key: z.string(),
    modifiers: z.array(z.string()),
  }),
  z.object({
    type: z.literal('scroll'),
    deltaX: z.number(),
    deltaY: z.number(),
  }),
]);

it('correctly parses click event', () => {
  const schema = canonize(Event);
  expect(schema.parse({ type: 'click', x: 100, y: 200, button: 'left' })).toEqual({
    type: 'click',
    x: 100,
    y: 200,
    button: 'left',
  });
});

it('correctly coerces click event', () => {
  const schema = canonize(Event);
  expect(schema.parse({ type: 'CLICK', x: '100', y: '200', button: 'LEFT' })).toEqual({
    type: 'click',
    x: 100,
    y: 200,
    button: 'left',
  });
});

it('correctly parses keypress event', () => {
  const schema = canonize(Event);
  expect(
    schema.parse({
      type: 'keypress',
      key: 'Enter',
      modifiers: ['ctrl', 'shift'],
    }),
  ).toEqual({
    type: 'keypress',
    key: 'Enter',
    modifiers: ['ctrl', 'shift'],
  });
});

it('correctly coerces keypress event', () => {
  const schema = canonize(Event);
  expect(
    schema.parse({
      type: 'keypress',
      key: 13,
      modifiers: 'ctrl,shift',
    }),
  ).toEqual({
    type: 'keypress',
    key: '13',
    modifiers: ['ctrl', 'shift'],
  });
});

it('correctly parses scroll event', () => {
  const schema = canonize(Event);
  expect(schema.parse({ type: 'scroll', deltaX: 10, deltaY: -20 })).toEqual({
    type: 'scroll',
    deltaX: 10,
    deltaY: -20,
  });
});

it('correctly coerces scroll event', () => {
  const schema = canonize(Event);
  expect(schema.parse({ type: 'scroll', deltaX: '10', deltaY: '-20' })).toEqual({
    type: 'scroll',
    deltaX: 10,
    deltaY: -20,
  });
});

// Discriminated union with dates
const Notification = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('email'),
    to: z.string(),
    subject: z.string(),
    sentAt: z.date(),
  }),
  z.object({
    type: z.literal('sms'),
    phone: z.string(),
    message: z.string(),
    sentAt: z.date(),
  }),
]);

it('correctly parses email notification', () => {
  const schema = canonize(Notification);
  const sentAt = new Date('2024-01-15');
  expect(
    schema.parse({
      type: 'email',
      to: 'test@example.com',
      subject: 'Hello',
      sentAt,
    }),
  ).toEqual({
    type: 'email',
    to: 'test@example.com',
    subject: 'Hello',
    sentAt,
  });
});

it('correctly coerces email notification', () => {
  const schema = canonize(Notification);
  const result = schema.parse({
    type: 'email',
    to: 'test@example.com',
    subject: 123,
    sentAt: '2024-01-15T10:30:00.000Z',
  });
  expect(result.type).toBe('email');
  expect(result.subject).toBe('123');
  expect(result.sentAt).toBeInstanceOf(Date);
});

it('correctly coerces sms notification', () => {
  const schema = canonize(Notification);
  const result = schema.parse({
    type: 'sms',
    phone: 5551234567,
    message: 'Hello',
    sentAt: 1609459200000,
  });
  expect(result.type).toBe('sms');
  expect(result.phone).toBe('5551234567');
  expect(result.sentAt).toEqual(new Date(1609459200000));
});

// Zod wrappers
it('correctly handles optional discriminated union', () => {
  const schema = canonize(Result.optional());
  expect(schema.parse(undefined)).toBe(undefined);
  expect(schema.parse({ status: 'success', data: 'hello' })).toEqual({
    status: 'success',
    data: 'hello',
  });
});

it('correctly handles nullable discriminated union', () => {
  const schema = canonize(Result.nullable());
  expect(schema.parse(null)).toBe(null);
  expect(schema.parse({ status: 'error', message: 'failed' })).toEqual({
    status: 'error',
    message: 'failed',
  });
});

it('correctly coerces in optional discriminated union', () => {
  const schema = canonize(Result.optional());
  expect(schema.parse({ status: 'SUCCESS', data: 456 })).toEqual({
    status: 'success',
    data: '456',
  });
});
