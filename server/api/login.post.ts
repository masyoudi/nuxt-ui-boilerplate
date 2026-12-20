import { loginSchema as schema } from '~~/shared/schemas/auth';
import type { AuthSessionData } from '~~/server/types/session';
import { authSessionConfig } from '~~/server/utils/session';

export default defineSafeHandler(async (event) => {
  const { data: input } = await useValidateBody(event, { schema });
  const session = await useSession<AuthSessionData>(event, authSessionConfig);

  await session.update({
    name: input.email.split('@')[0],
    email: input.email,
    expiry: Date.now() + (authSessionConfig.maxAge! * 1000)
  });
  const data = {
    success: true
  };

  return {
    data
  };
});
