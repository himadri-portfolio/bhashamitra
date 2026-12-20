import {
  Env,
  HttpError,
  hashPassword,
  isValidEmail,
  jsonResponse,
  logAdminAction,
  readJsonBody,
  requireAdmin,
} from './_shared';

interface ResetBody {
  email?: string;
  newPassword?: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const data = await readJsonBody<ResetBody>(request);
  const email = String(data.email || '').trim();
  const newPassword = String(data.newPassword || '');

  if (!email || !newPassword) {
    throw new HttpError(400, 'ইমেইল এবং নতুন পাসওয়ার্ড দিন।');
  }
  if (!isValidEmail(email)) {
    throw new HttpError(400, 'সঠিক ইমেইল দিন।');
  }
  if (newPassword.length < 6) {
    throw new HttpError(400, 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
  }

  const newHash = await hashPassword(newPassword, env.PASSWORD_PEPPER || '');
  const res = await env.DB.prepare('UPDATE users SET password = ? WHERE email = ?')
    .bind(newHash, email)
    .run();

  if (!res.meta?.changes) {
    throw new HttpError(404, 'User not found');
  }

  await logAdminAction(env, 'password_reset', email, 'Admin reset user password');

  return jsonResponse({ message: 'Password reset successful' });
};
