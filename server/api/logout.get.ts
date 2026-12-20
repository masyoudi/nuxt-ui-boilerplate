import { authSessionConfig } from '~~/server/utils/session';

export default defineSafeHandler(async (event) => {
  const session = await useSession(event, authSessionConfig);

  await session.clear();
  const data = {
    success: true
  };

  return {
    data
  };
});
