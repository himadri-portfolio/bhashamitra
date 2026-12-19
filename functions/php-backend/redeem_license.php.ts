import {
  Env,
  HttpError,
  jsonResponse,
  readJsonBody,
  requireUser,
  sha256Hex,
} from './_shared';

interface RedeemBody {
  key?: string;
}

interface LicenseRow {
  id: number;
  redeemed_by_user_id: number | null;
  revoked: number;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const user = await requireUser(request, env);
  const data = await readJsonBody<RedeemBody>(request);
  const key = (data.key || '').trim();

  if (!key) {
    throw new HttpError(400, 'লাইসেন্স কী প্রদান করুন।');
  }

  const hash = await sha256Hex(key);

  const license = await env.DB.prepare(
    'SELECT id, redeemed_by_user_id, revoked FROM license_keys WHERE key_hash = ? LIMIT 1'
  )
    .bind(hash)
    .first<LicenseRow>();

  if (!license) {
    throw new HttpError(400, 'ভুল লাইসেন্স কী।');
  }
  if (license.revoked) {
    throw new HttpError(400, 'এই কী-টি বাতিল করা হয়েছে।');
  }
  if (license.redeemed_by_user_id !== null) {
    throw new HttpError(400, 'এই কী-টি ইতিমধ্যেই ব্যবহার করা হয়েছে।');
  }

  const updateKey = await env.DB.prepare(
    `UPDATE license_keys
     SET redeemed_by_user_id = ?, redeemed_at = datetime('now')
     WHERE id = ? AND redeemed_by_user_id IS NULL AND revoked = 0`
  )
    .bind(user.id, license.id)
    .run();

  if (!updateKey.meta?.changes) {
    throw new HttpError(400, 'এই কী-টি ইতিমধ্যেই ব্যবহার করা হয়েছে।');
  }

  await env.DB.prepare(
    `UPDATE users
     SET plan = 'pro', pro_activated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(user.id)
    .run();

  return jsonResponse({
    ok: true,
    message: 'অভিনন্দন! আপনার প্রো প্ল্যান অ্যাক্টিভেট হয়েছে।',
    plan: 'pro',
  });
};
