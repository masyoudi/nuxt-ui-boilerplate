import type { H3Event } from 'h3';
import { updateProfileSchema } from '~~/server/domains/identity/profile/schema';
import service from '~~/server/domains/identity/profile/service';

async function handler(event: H3Event) {
  const { data: input } = await useValidateBody(event, { schema: updateProfileSchema });
  const data = await service.update(input);

  if (data) {
    throw createError({ status: 500, message: 'test error' });
  }

  return {
    data
  };
}

export default defineSafeHandler({
  onRequest: [authHandler],
  handler
});
