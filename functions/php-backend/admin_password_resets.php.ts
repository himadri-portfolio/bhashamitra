import {
  Env,
  HttpError,
  hashPassword,
  jsonResponse,
  logAdminAction,
  readJsonBody,
  requireAdmin,
} from './_shared';

interface ProcessResetBody {
  id?: number;
  action?: string;
  tempPassword?: string;
  adminNote?: string;
}

interface ResetReqRow {
  id: number;
  user_id: number | null;
  email: string;
  verification_hint: string;
  status: string;
}

function generateReadableTempPassword(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let out = 'BM-';
  for (let i = 0; i < bytes.length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const url = new URL(request.url);
  const status = (url.searchParams.get('status') || '').trim().toLowerCase();
  const search = (url.searchParams.get('search') || '').trim();
  const limit = Math.min(500, Math.max(1, Number.parseInt(url.searchParams.get('limit') || '200', 10) || 200));

  const where: string[] = ['1=1'];
  const params: Array<string | number> = [];

  if (status === 'pending' || status === 'completed' || status === 'rejected') {
    where.push('r.status = ?');
    params.push(status);
  }
  if (search !== '') {
    where.push('(r.email LIKE ? OR r.verification_hint LIKE ? OR COALESCE(r.note, \'\') LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const listQuery = env.DB.prepare(
    `SELECT r.id, r.user_id, r.email, r.verification_hint, r.note, r.status, r.admin_note,
            r.created_at, r.processed_at,
            u.id AS matched_user_id, u.name AS matched_user_name, u.plan AS matched_user_plan,
            (SELECT o.trx_id || ' (****' || o.sender_last4 || ')'
             FROM payment_orders o
             WHERE lower(o.email) = lower(r.email)
             ORDER BY o.id DESC LIMIT 1) AS latest_order_hint,
            (SELECT '****' || COALESCE(lk.key_last4, '')
             FROM license_keys lk
             WHERE lk.redeemed_by_user_id = u.id OR lower(COALESCE(lk.issued_to, '')) = lower(r.email)
             ORDER BY lk.id DESC LIMIT 1) AS latest_license_hint
     FROM password_reset_requests r
     LEFT JOIN users u ON u.id = r.user_id OR lower(u.email) = lower(r.email)
     WHERE ${where.join(' AND ')}
     ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.id DESC
     LIMIT ?`
  ).bind(...params, limit);

  const countsQuery = env.DB.prepare(
    `SELECT
       SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
       SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_count,
       SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected_count
     FROM password_reset_requests`
  );

  const [listRes, countsRes] = await env.DB.batch([listQuery, countsQuery]);
  const countsRow = ((countsRes.results || [])[0] || {}) as {
    pending_count?: number;
    completed_count?: number;
    rejected_count?: number;
  };

  return jsonResponse({
    ok: true,
    counts: {
      pending: Number(countsRow.pending_count || 0),
      completed: Number(countsRow.completed_count || 0),
      rejected: Number(countsRow.rejected_count || 0),
    },
    requests: listRes.results || [],
  });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const data = await readJsonBody<ProcessResetBody>(request);
  const id = Number(data.id || 0);
  const action = String(data.action || '').trim().toLowerCase();
  const adminNote = String(data.adminNote || '').trim().slice(0, 300);

  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, 'Invalid request id');
  }
  if (action !== 'approve' && action !== 'reject') {
    throw new HttpError(400, "Action must be 'approve' or 'reject'");
  }

  const reqRow = await env.DB.prepare(
    'SELECT id, user_id, email, verification_hint, status FROM password_reset_requests WHERE id = ? LIMIT 1'
  )
    .bind(id)
    .first<ResetReqRow>();

  if (!reqRow) {
    throw new HttpError(404, 'Reset request not found');
  }
  if (reqRow.status !== 'pending') {
    throw new HttpError(400, `এই অনুরোধটি ইতিমধ্যেই ${reqRow.status} অবস্থায় রয়েছে।`);
  }

  if (action === 'reject') {
    const upd = await env.DB.prepare(
      `UPDATE password_reset_requests
       SET status = 'rejected', admin_note = ?, processed_at = datetime('now')
       WHERE id = ? AND status = 'pending'`
    )
      .bind(adminNote || 'Verification failed / rejected by admin', id)
      .run();

    if (!upd.meta?.changes) {
      throw new HttpError(409, 'Request was already processed');
    }

    await logAdminAction(
      env,
      'password_reset_rejected',
      reqRow.email,
      `request#${id}${adminNote ? `, note=${adminNote}` : ''}`
    );

    return jsonResponse({ ok: true, id, status: 'rejected', message: 'Reset request rejected' });
  }

  const user = await env.DB.prepare(
    'SELECT id, name, email FROM users WHERE id = ? OR lower(email) = lower(?) LIMIT 1'
  )
    .bind(reqRow.user_id || 0, reqRow.email)
    .first<{ id: number; name: string; email: string }>();

  if (!user) {
    throw new HttpError(404, 'এই ইমেইলের কোনো রেজিস্টার্ড অ্যাকাউন্ট পাওয়া যায়নি।');
  }

  const customPass = String(data.tempPassword || '').trim();
  if (customPass && customPass.length < 6) {
    throw new HttpError(400, 'অস্থায়ী পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
  }
  const finalPass = customPass || generateReadableTempPassword();
  const passwordHash = await hashPassword(finalPass, env.PASSWORD_PEPPER || '');

  const batchRes = await env.DB.batch([
    env.DB.prepare(
      'UPDATE users SET password = ?, session_token = NULL, token_expires_at = NULL WHERE id = ?'
    ).bind(passwordHash, user.id),
    env.DB.prepare(
      `UPDATE password_reset_requests
       SET status = 'completed', user_id = ?, admin_note = ?, processed_at = datetime('now')
       WHERE id = ? AND status = 'pending'`
    ).bind(user.id, adminNote || 'Temp password issued by admin', id),
  ]);

  if (!batchRes[0]?.meta?.changes || !batchRes[1]?.meta?.changes) {
    throw new HttpError(409, 'অনুরোধটি ইতিমধ্যেই প্রসেস হয়েছে বা ইউজার পাওয়া যায়নি।');
  }

  await logAdminAction(
    env,
    'password_reset_approved',
    user.email,
    `request#${id}, user#${user.id} (session cleared)`
  );

  return jsonResponse({
    ok: true,
    id,
    status: 'completed',
    email: user.email,
    name: user.name,
    temp_password: finalPass,
    message: `${user.email}-এর পাসওয়ার্ড রিসেট সম্পন্ন হয়েছে!`,
  });
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id') || 0);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, 'Invalid request id');
  }

  const del = await env.DB.prepare('DELETE FROM password_reset_requests WHERE id = ?').bind(id).run();
  if (!del.meta?.changes) {
    throw new HttpError(404, 'Reset request not found');
  }

  await logAdminAction(env, 'password_reset_deleted', `request#${id}`, 'Admin deleted reset request');
  return jsonResponse({ ok: true, message: 'Reset request deleted' });
};
