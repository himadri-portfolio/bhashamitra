import {
  Env,
  HttpError,
  hashPassword,
  jsonResponse,
  randomHex,
  readJsonBody,
  requireUser,
  verifyPassword,
} from './_shared';

interface ChangePasswordBody {
  currentPassword?: string;
  newPassword?: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const authUser = await requireUser(request, env);
  const data = await readJsonBody<ChangePasswordBody>(request);

  const currentPassword = String(data.currentPassword || '');
  const newPassword = String(data.newPassword || '');

  if (!currentPassword || !newPassword) {
    throw new HttpError(400, 'বর্তমান এবং নতুন পাসওয়ার্ড উভয়ই দিন।');
  }
  if (newPassword.length < 6 || newPassword.length > 128) {
    throw new HttpError(400, 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
  }

  const row = await env.DB.prepare('SELECT password FROM users WHERE id = ? LIMIT 1')
    .bind(authUser.id)
    .first<{ password: string }>();

  if (!row) {
    throw new HttpError(404, 'অ্যাকাউন্ট পাওয়া যায়নি।');
  }

  const check = await verifyPassword(currentPassword, row.password, env.PASSWORD_PEPPER || '');
  if (check !== 'ok') {
    throw new HttpError(401, 'বর্তমান পাসওয়ার্ড সঠিক নয়।');
  }

  const newHash = await hashPassword(newPassword, env.PASSWORD_PEPPER || '');
  const freshToken = randomHex(32);

  await env.DB.prepare(
    `UPDATE users
     SET password = ?, session_token = ?, token_expires_at = datetime('now', '+30 days')
     WHERE id = ?`
  )
    .bind(newHash, freshToken, authUser.id)
    .run();

  return jsonResponse({
    ok: true,
    token: freshToken,
    message: 'পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!',
  });
};
