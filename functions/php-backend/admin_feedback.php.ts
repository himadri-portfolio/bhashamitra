import {
  Env,
  HttpError,
  jsonResponse,
  readJsonBody,
  requireAdmin,
} from './_shared';

interface FeedbackUpdateBody {
  id?: number;
  status?: string;
  adminNote?: string;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const url = new URL(request.url);
  const status = (url.searchParams.get('status') || '').trim();
  const category = (url.searchParams.get('category') || '').trim();
  const search = (url.searchParams.get('search') || '').trim();
  const limit = Math.min(500, Math.max(1, Number.parseInt(url.searchParams.get('limit') || '200', 10) || 200));

  const where: string[] = ['1=1'];
  const params: Array<string | number> = [];

  if (status === 'open' || status === 'resolved') {
    where.push('status = ?');
    params.push(status);
  }
  if (category === 'wrong_word' || category === 'bug' || category === 'feature' || category === 'support') {
    where.push('category = ?');
    params.push(category);
  }
  if (search !== '') {
    where.push('(email LIKE ? OR original_word LIKE ? OR suggested_word LIKE ? OR details LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }

  const listQuery = env.DB.prepare(
    `SELECT id, user_id, email, category, app_version, original_word, suggested_word,
            details, status, admin_note, created_at, resolved_at
     FROM user_feedback
     WHERE ${where.join(' AND ')}
     ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END, id DESC
     LIMIT ?`
  ).bind(...params, limit);

  const countsQuery = env.DB.prepare(
    `SELECT
       SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open_count,
       SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) AS resolved_count
     FROM user_feedback`
  );

  const [listRes, countsRes] = await env.DB.batch([listQuery, countsQuery]);
  const countsRow = ((countsRes.results || [])[0] || {}) as {
    open_count?: number;
    resolved_count?: number;
  };

  return jsonResponse({
    ok: true,
    counts: {
      open: Number(countsRow.open_count || 0),
      resolved: Number(countsRow.resolved_count || 0),
    },
    feedback: listRes.results || [],
  });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const data = await readJsonBody<FeedbackUpdateBody>(request);
  const id = Number(data.id || 0);
  const status = String(data.status || '').trim().toLowerCase();
  const adminNote = String(data.adminNote || '').trim().slice(0, 300);

  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, 'Invalid feedback id');
  }
  if (status !== 'open' && status !== 'resolved') {
    throw new HttpError(400, "Status must be 'open' or 'resolved'");
  }

  const upd = await env.DB.prepare(
    `UPDATE user_feedback
     SET status = ?, admin_note = COALESCE(NULLIF(?, ''), admin_note),
         resolved_at = CASE WHEN ? = 'resolved' THEN datetime('now') ELSE NULL END
     WHERE id = ?`
  )
    .bind(status, adminNote, status, id)
    .run();

  if (!upd.meta?.changes) {
    throw new HttpError(404, 'Feedback not found');
  }

  return jsonResponse({ ok: true, message: `Feedback marked as ${status}` });
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id') || 0);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, 'Invalid feedback id');
  }

  const del = await env.DB.prepare('DELETE FROM user_feedback WHERE id = ?').bind(id).run();
  if (!del.meta?.changes) {
    throw new HttpError(404, 'Feedback not found');
  }

  return jsonResponse({ ok: true, message: 'Feedback deleted' });
};
