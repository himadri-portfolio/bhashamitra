import {
  Env,
  HttpError,
  isValidEmail,
  jsonResponse,
  readJsonBody,
} from './_shared';

interface FeedbackBody {
  email?: string;
  category?: string;
  app_version?: string;
  original_word?: string;
  suggested_word?: string;
  details?: string;
}

const VALID_CATEGORIES = new Set(['wrong_word', 'bug', 'feature', 'support']);

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const data = await readJsonBody<FeedbackBody>(request);

  const category = String(data.category || 'wrong_word').trim().toLowerCase();
  const appVersion = String(data.app_version || '').trim().slice(0, 32);
  const originalWord = String(data.original_word || '').trim().slice(0, 120);
  const suggestedWord = String(data.suggested_word || '').trim().slice(0, 120);
  let details = String(data.details || '').trim().slice(0, 1200);
  let email = String(data.email || '').trim().toLowerCase();

  if (!VALID_CATEGORIES.has(category)) {
    throw new HttpError(400, 'সঠিক ক্যাটাগরি নির্বাচন করুন।');
  }
  if (email && !isValidEmail(email)) {
    throw new HttpError(400, 'সঠিক ইমেইল ঠিকানা দিন (অথবা ফাঁকা রাখুন)।');
  }
  if (!details && originalWord) {
    details = `ভুল/মিসিং শব্দ: ${originalWord}${suggestedWord ? ' -> ' + suggestedWord : ''}`;
  }
  if (details.length < 3) {
    throw new HttpError(400, 'অনুগ্রহ করে বিস্তারিত লিখুন (কমপক্ষে ৩ অক্ষর)।');
  }

  // Optional session lookup if caller sends Bearer user token
  let userId: number | null = null;
  const auth = request.headers.get('Authorization') || '';
  const match = auth.match(/^Bearer\s+(.+)$/i);
  if (match && match[1]) {
    const u = await env.DB.prepare(
      "SELECT id, email FROM users WHERE session_token = ? AND token_expires_at > datetime('now') LIMIT 1"
    )
      .bind(match[1].trim())
      .first<{ id: number; email: string }>();
    if (u) {
      userId = u.id;
      if (!email) email = u.email;
    }
  }

  const res = await env.DB.prepare(
    `INSERT INTO user_feedback (user_id, email, category, app_version, original_word, suggested_word, details)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      userId,
      email || null,
      category,
      appVersion || null,
      originalWord || null,
      suggestedWord || null,
      details
    )
    .run();

  return jsonResponse(
    {
      ok: true,
      feedback_id: Number(res.meta?.last_row_id || 0),
      message: 'ধন্যবাদ! আপনার মতামত / রিপোর্ট সফলভাবে পাঠানো হয়েছে।',
    },
    201
  );
};
