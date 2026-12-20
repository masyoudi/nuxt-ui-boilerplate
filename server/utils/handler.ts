import type { H3Event, EventHandler, EventHandlerRequest } from 'h3';
import { createError, defineEventHandler, isError } from 'h3';

type SafeHandlerMiddleware = (event: H3Event) => void | Promise<void>;
type HandlerFn<T> = (event: H3Event) => T | Promise<T>;

type SafeHandlerOptions<T> = {
  onRequest?: SafeHandlerMiddleware | SafeHandlerMiddleware[];
  handler: HandlerFn<T>;
  catch?: (err: any, event: H3Event) => Error;
};

export function defineSafeHandler<T>(options: SafeHandlerOptions<T>): EventHandler<EventHandlerRequest, Promise<T>>;
export function defineSafeHandler<T>(handler: HandlerFn<T>): EventHandler<EventHandlerRequest, Promise<T>>;
export function defineSafeHandler<T>(input: SafeHandlerOptions<T> | HandlerFn<T>) {
  const options: SafeHandlerOptions<T> = typeof input === 'function' ? { handler: input } : input;
  const middlewares = options.onRequest ? (Array.isArray(options.onRequest) ? options.onRequest : [options.onRequest]) : [];

  return defineEventHandler(async (event) => {
    try {
      for (const middleware of middlewares) {
        await middleware(event);
      }

      return await options.handler(event);
    }
    catch (err) {
      if (options.catch) {
        throw options.catch(err, event);
      }

      if (isError(err)) {
        throw err;
      }

      throw createError({
        status: 500,
        message: 'Internal Server Error',
        cause: err
      });
    }
  });
}

export function authHandler(event: H3Event) {
  if (typeof event.context.session === 'undefined') {
    throw createError({ statusCode: 403, message: 'Forbidden' });
  }
}
