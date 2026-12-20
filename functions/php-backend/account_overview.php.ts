import {
  Env,
  decryptLicenseKey,
  jsonResponse,
  requireUser,
} from './_shared';

interface UserMetaRow {
  id: number;
  name: string;
  email: string;
  plan: 'free' | 'pro';
  pro_activated_at: string | null;
  created_at: string;
}

interface LicenseOverviewRow {
  id: number;
  key_last4: string | null;
  issued_to: string | null;
  issued_at: string | null;
  redeemed_by_user_id: number | null;
  redeemed_at: string | null;
  revoked: number;
  key_ciphertext: string | null;
  key_iv: string | null;
  key_tag: string | null;
}

interface OrderOverviewRow {
  id: number;
  payment_method: 'bkash' | 'nagad';
  sender_last4: string;
  trx_id: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  admin_note: string | null;
  created_at: string;
  processed_at: string | null;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const authUser = await requireUser(request, env);

  const profile = await env.DB.prepare(
    'SELECT id, name, email, plan, pro_activated_at, created_at FROM users WHERE id = ? LIMIT 1'
  )
    .bind(authUser.id)
    .first<UserMetaRow>();

  const licensesRes = await env.DB.prepare(
    `SELECT id, key_last4, issued_to, issued_at, redeemed_by_user_id, redeemed_at, revoked,
            key_ciphertext, key_iv, key_tag
     FROM license_keys
     WHERE redeemed_by_user_id = ? OR LOWER(issued_to) = LOWER(?)
     ORDER BY id DESC
     LIMIT 20`
  )
    .bind(authUser.id, authUser.email)
    .all<LicenseOverviewRow>();

  const ordersRes = await env.DB.prepare(
    `SELECT id, payment_method, sender_last4, trx_id, amount, status, admin_note, created_at, processed_at
     FROM payment_orders
     WHERE user_id = ? OR LOWER(email) = LOWER(?)
     ORDER BY id DESC
     LIMIT 20`
  )
    .bind(authUser.id, authUser.email)
    .all<OrderOverviewRow>();

  const licenses = await Promise.all(
    (licensesRes.results || []).map(async (row) => {
      let plainKey: string | null = null;
      if (!row.revoked && row.key_ciphertext && row.key_iv && row.key_tag && env.LICENSE_ENC_KEY) {
        try {
          plainKey = await decryptLicenseKey(row.key_ciphertext, row.key_iv, row.key_tag, env.LICENSE_ENC_KEY);
        } catch {
          plainKey = null;
        }
      }
      return {
        id: row.id,
        masked_key: `BM-PRO-****-****-****-${row.key_last4 ?? '****'}`,
        license_key: plainKey,
        redeemed: row.redeemed_by_user_id === authUser.id,
        redeemed_at: row.redeemed_at,
        issued_at: row.issued_at,
        revoked: Boolean(row.revoked),
      };
    })
  );

  return jsonResponse({
    ok: true,
    user: profile || {
      id: authUser.id,
      name: authUser.name,
      email: authUser.email,
      plan: authUser.plan,
      pro_activated_at: null,
      created_at: null,
    },
    licenses,
    orders: ordersRes.results || [],
  });
};
