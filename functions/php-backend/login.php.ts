import {
  Env,
  HttpError,
  jsonResponse,
  randomHex,
  readJsonBody,
  verifyPassword,
} from './_shared';

interface LoginBody {
  email?: string;
  password?: string;
}

interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  plan: 'free' | 'pro';
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const data = await readJsonBody<LoginBody>(request);
  const email = (data.email || '').trim();
  const password = data.password || '';

  if (!email || !password) {
    throw new HttpError(400, 'ইমেইল ও পাসওয়ার্ড দিন।');
  }

  const user = await env.DB.prepare(
    'SELECT id, name, email, password, plan FROM users WHERE email = ? LIMIT 1'
  )
    .bind(email)
    .first<UserRow>();

  if (!user) {
    throw new HttpError(401, 'ইমেইল বা পাসওয়ার্ড ভুল।');
  }

  const check = await verifyPassword(password, user.password, env.PASSWORD_PEPPER || '');
  if (check === 'legacy_bcrypt') {
    throw new HttpError(
      401,
      'সিস্টেম আপগ্রেডের কারণে পুরোনো অ্যাকাউন্টের পাসওয়ার্ড একবার রিসেট করতে হবে। অনুগ্রহ করে support@bhashamitra.top-এ যোগাযোগ করুন।'
    );
  }
  if (check !== 'ok') {
    throw new HttpError(401, 'ইমেইল বা পাসওয়ার্ড ভুল।');
  }

  const token = randomHex(32);
  await env.DB.prepare(
    `UPDATE users
     SET session_token = ?, token_expires_at = datetime('now', '+30 days')
     WHERE id = ?`
  )
    .bind(token, user.id)
    .run();

  return jsonResponse({
    message: 'লগইন সফল!',
    token,
    user: {
      uid: String(user.id),
      displayName: user.name,
      email: user.email,
      plan: user.plan || 'free',
    },
  });
};
