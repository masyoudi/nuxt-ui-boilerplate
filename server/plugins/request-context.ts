import { randomUUID } from 'node:crypto';

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('request', (event) => {
    event.context.requestId = randomUUID();
    event.context.requestStart = performance.now();

    setResponseHeaders(event, {
      'X-Frame-Options': 'SAMEORIGIN',
      'X-Content-Type-Options': 'nosniff'
    });
  });
});
