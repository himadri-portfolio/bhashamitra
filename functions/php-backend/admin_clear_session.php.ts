import {
  Env,
  HttpError,
  jsonResponse,
  logAdminAction,
  readJsonBody,
  requireAdmin,
} from './_shared';

interface ClearSessionBody {
  userId?: number;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const data = await readJsonBody<ClearSessionBody>(request);
  const userId = Number(data.userId || 0);

  if (!Number.isInteger(userId) || userId <= 0) {
    throw new HttpError(400, 'Invalid user id');
  }

  const res = await env.DB.prepare(
    'UPDATE users SET session_token = NULL, token_expires_at = NULL WHERE id = ?'
  )
    .bind(userId)
    .run();

  if (!res.meta?.changes) {
    throw new HttpError(404, 'User not found');
  }

  await logAdminAction(env, 'session_cleared', `user#${userId}`, 'Admin cleared active session token');

  return jsonResponse({ ok: true, message: 'User login session cleared' });
};
