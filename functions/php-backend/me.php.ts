import { Env, jsonResponse, requireUser } from './_shared';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const user = await requireUser(request, env);

  return jsonResponse({
    user: {
      uid: String(user.id),
      displayName: user.name,
      email: user.email,
      plan: user.plan,
    },
  });
};
