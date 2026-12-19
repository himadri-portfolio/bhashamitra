import {
  Env,
  HttpError,
  hashPassword,
  isValidEmail,
  jsonResponse,
  randomHex,
  readJsonBody,
} from './_shared';

interface RegisterBody {
  name?: string;
  email?: string;
  password?: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const data = await readJsonBody<RegisterBody>(request);
  const name = (data.name || '').trim();
  const email = (data.email || '').trim();
  const password = data.password || '';

  if (!name || !email || !password) {
    throw new HttpError(400, 'অসম্পূর্ণ তথ্য।');
  }

  if (!isValidEmail(email)) {
    throw new HttpError(400, 'সঠিক ইমেইল দিন।');
  }

  if (password.length < 6) {
    throw new HttpError(400, 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
  }

  const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ? LIMIT 1')
    .bind(email)
    .first<{ id: number }>();

  if (existing) {
    throw new HttpError(400, 'এই ইমেইল দিয়ে ইতিমধ্যে একাউন্ট আছে।');
  }

  const passwordHash = await hashPassword(password, env.PASSWORD_PEPPER || '');
  const token = randomHex(32);

  const inserted = await env.DB.prepare(
    `INSERT INTO users (name, email, password, plan, session_token, token_expires_at)
     VALUES (?, ?, ?, 'free', ?, datetime('now', '+30 days'))`
  )
    .bind(name, email, passwordHash, token)
    .run();

  const userId = inserted.meta?.last_row_id;
  if (!userId) {
    throw new HttpError(503, 'সার্ভার এরর।');
  }

  return jsonResponse(
    {
      message: 'রেজিস্ট্রেশন সফল!',
      token,
      user: {
        uid: String(userId),
        displayName: name,
        email,
        plan: 'free',
      },
    },
    201
  );
};
