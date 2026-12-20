import { Env, HttpError, jsonResponse, logAdminAction, requireAdmin } from './_shared';

interface UserJoinRow {
  id: number;
  name: string;
  email: string;
  created_at: string;
  plan: 'free' | 'pro';
  pro_activated_at: string | null;
  lk_id: number | null;
  key_hash: string | null;
  redeemed_at: string | null;
  revoked: number | null;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const { results } = await env.DB.prepare(
    `SELECT u.id, u.name, u.email, u.created_at, u.plan, u.pro_activated_at,
            lk.id AS lk_id, lk.key_hash, lk.redeemed_at, lk.revoked
     FROM users u
     LEFT JOIN license_keys lk ON lk.redeemed_by_user_id = u.id
     ORDER BY u.id DESC, lk.id DESC`
  ).all<UserJoinRow>();

  const usersMap = new Map<number, any>();
  for (const row of results) {
    let entry = usersMap.get(row.id);
    if (!entry) {
      entry = {
        id: row.id,
        name: row.name,
        email: row.email,
        created_at: row.created_at,
        plan: row.plan,
        pro_activated_at: row.pro_activated_at,
        license_count: 0,
        latest_license: null,
        licenses: [],
      };
      usersMap.set(row.id, entry);
    }

    if (row.lk_id !== null) {
      const license = {
        id: row.lk_id,
        key_hash: row.key_hash,
        redeemed_at: row.redeemed_at,
        revoked: Number(row.revoked ?? 0),
      };
      entry.licenses.push(license);
      entry.license_count++;
      if (entry.latest_license === null) {
        entry.latest_license = license;
      }
    }
  }

  return jsonResponse(Array.from(usersMap.values()));
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const url = new URL(request.url);
  const idStr = url.searchParams.get('id') || '';
  if (!/^\d+$/.test(idStr)) {
    throw new HttpError(400, 'Invalid user id');
  }
  const userId = Number(idStr);

  const [, deleteRes] = await env.DB.batch([
    env.DB.prepare('UPDATE license_keys SET redeemed_by_user_id = NULL WHERE redeemed_by_user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(userId),
  ]);

  if (!deleteRes.meta?.changes) {
    throw new HttpError(404, 'User not found');
  }

  await logAdminAction(env, 'user_deleted', `user#${userId}`, 'Admin deleted user account');

  return jsonResponse({ message: 'User deleted' });
};
