export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('error', (error, { event }) => {
    const start = event?.context.requestStart;
    const data = {
      message: error.message,
      request_id: event?.context.requestId,
      method: event?.method,
      url: event?.path,
      ua: event?.headers.get('user-agent'),
      duration_ms: start !== undefined ? Number((performance.now() - start).toFixed(2)) : undefined
    };

    logger.error(data);
  });
});
