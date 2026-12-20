import { Env, jsonResponse, requireAdmin } from './_shared';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const url = new URL(request.url);
  const action = (url.searchParams.get('action') || '').trim();
  const search = (url.searchParams.get('search') || '').trim();
  const limit = Math.min(500, Math.max(1, Number.parseInt(url.searchParams.get('limit') || '200', 10) || 200));

  const where: string[] = ['1=1'];
  const params: Array<string | number> = [];

  if (action !== '') {
    where.push('action = ?');
    params.push(action);
  }
  if (search !== '') {
    where.push('(action LIKE ? OR target LIKE ? OR details LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const { results } = await env.DB.prepare(
    `SELECT id, action, target, details, created_at
     FROM admin_audit_logs
     WHERE ${where.join(' AND ')}
     ORDER BY id DESC
     LIMIT ?`
  )
    .bind(...params, limit)
    .all();

  return jsonResponse({ ok: true, logs: results || [] });
};
