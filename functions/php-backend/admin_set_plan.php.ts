import { Env, HttpError, jsonResponse, logAdminAction, readJsonBody, requireAdmin } from './_shared';

interface SetPlanBody {
  userId?: number;
  plan?: string;
  revokeLicenses?: boolean;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const data = await readJsonBody<SetPlanBody>(request);
  const userId = Number(data.userId || 0);
  const plan = String(data.plan || '');
  const revokeLicenses = Boolean(data.revokeLicenses);

  if (!Number.isInteger(userId) || userId <= 0 || (plan !== 'free' && plan !== 'pro')) {
    throw new HttpError(400, "Id এবং সঠিক plan ('free'/'pro') দিন।");
  }

  const existing = await env.DB.prepare('SELECT id FROM users WHERE id = ? LIMIT 1')
    .bind(userId)
    .first<{ id: number }>();
  if (!existing) {
    throw new HttpError(404, 'ইউজার পাওয়া যায়নি।');
  }

  const statements: D1PreparedStatement[] = [];
  if (plan === 'pro') {
    statements.push(
      env.DB.prepare("UPDATE users SET plan = 'pro', pro_activated_at = datetime('now') WHERE id = ?").bind(userId)
    );
  } else {
    statements.push(
      env.DB.prepare("UPDATE users SET plan = 'free', pro_activated_at = NULL WHERE id = ?").bind(userId)
    );
    if (revokeLicenses) {
      statements.push(
        env.DB.prepare('UPDATE license_keys SET revoked = 1 WHERE redeemed_by_user_id = ?').bind(userId)
      );
    }
  }

  await env.DB.batch(statements);

  const user = await env.DB.prepare(
    'SELECT id, name, email, plan, pro_activated_at FROM users WHERE id = ? LIMIT 1'
  )
    .bind(userId)
    .first();

  await logAdminAction(
    env,
    'plan_updated',
    (user as { email?: string } | null)?.email || `user#${userId}`,
    `plan=${plan}, revokeLicenses=${plan === 'free' && revokeLicenses}`
  );

  return jsonResponse({
    message: 'Plan updated successfully',
    user,
    revokeLicenses: plan === 'free' && revokeLicenses,
  });
};
