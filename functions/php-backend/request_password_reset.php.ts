import {
  Env,
  HttpError,
  isValidEmail,
  jsonResponse,
  readJsonBody,
} from './_shared';

interface ResetRequestBody {
  email?: string;
  verificationHint?: string;
  note?: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const data = await readJsonBody<ResetRequestBody>(request);
  const email = String(data.email || '').trim().slice(0, 160);
  const verificationHint = String(data.verificationHint || '').trim().slice(0, 140);
  const note = String(data.note || '').trim().slice(0, 400);

  if (!isValidEmail(email)) {
    throw new HttpError(400, 'সঠিক ইমেইল ঠিকানা লিখুন।');
  }
  if (verificationHint.length < 2) {
    throw new HttpError(
      400,
      'পরিচয় যাচাইয়ের জন্য আপনার রেজিস্টার্ড নাম, শেষ TrxID বা ফোন নম্বরের শেষ ৪ ডিজিট দিন।'
    );
  }

  const existingPending = await env.DB.prepare(
    `SELECT id FROM password_reset_requests
     WHERE lower(email) = lower(?) AND status = 'pending'
     LIMIT 1`
  )
    .bind(email)
    .first<{ id: number }>();

  if (existingPending) {
    throw new HttpError(
      409,
      'এই ইমেইলের জন্য ইতিমধ্যে একটি পাসওয়ার্ড রিসেট অনুরোধ প্রক্রিয়াধীন রয়েছে। অনুগ্রহ করে অপেক্ষা করুন।'
    );
  }

  const user = await env.DB.prepare('SELECT id FROM users WHERE lower(email) = lower(?) LIMIT 1')
    .bind(email)
    .first<{ id: number }>();

  const res = await env.DB.prepare(
    `INSERT INTO password_reset_requests (user_id, email, verification_hint, note, status)
     VALUES (?, ?, ?, ?, 'pending')`
  )
    .bind(user ? user.id : null, email, verificationHint, note || null)
    .run();

  return jsonResponse(
    {
      ok: true,
      id: Number(res.meta?.last_row_id || 0),
      message:
        'ধন্যবাদ! আপনার পাসওয়ার্ড রিসেট অনুরোধ জমা হয়েছে। তথ্য যাচাই শেষে support@bhashamitra.top থেকে আপনার ইমেইলে নতুন পাসওয়ার্ড পাঠানো হবে।',
    },
    201
  );
};
