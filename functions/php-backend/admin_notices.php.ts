import {
  Env,
  HttpError,
  jsonResponse,
  logAdminAction,
  readJsonBody,
  requireAdmin,
} from './_shared';

interface NoticeBody {
  id?: number;
  is_active?: boolean;
  title?: string;
  message?: string;
  type?: string;
  target_plan?: string;
  cta_label?: string;
  cta_url?: string;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const { results } = await env.DB.prepare(
    `SELECT id, title, message, type, target_plan, cta_label, cta_url, is_active, created_at
     FROM announcements
     ORDER BY id DESC
     LIMIT 100`
  ).all();

  return jsonResponse({ ok: true, notices: results || [] });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const data = await readJsonBody<NoticeBody>(request);

  // Toggle active status if id + is_active provided
  if (data.id !== undefined && data.is_active !== undefined) {
    const id = Number(data.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new HttpError(400, 'Invalid announcement id');
    }
    const active = data.is_active ? 1 : 0;
    const upd = await env.DB.prepare('UPDATE announcements SET is_active = ? WHERE id = ?')
      .bind(active, id)
      .run();
    if (!upd.meta?.changes) {
      throw new HttpError(404, 'Announcement not found');
    }
    await logAdminAction(
      env,
      active ? 'notice_activated' : 'notice_paused',
      `notice#${id}`,
      `is_active=${active}`
    );
    return jsonResponse({ ok: true, message: active ? 'Notice activated' : 'Notice paused' });
  }

  const title = String(data.title || '').trim().slice(0, 140);
  const message = String(data.message || '').trim().slice(0, 600);
  const type = String(data.type || 'info').trim().toLowerCase();
  const targetPlan = String(data.target_plan || 'all').trim().toLowerCase();
  const ctaLabel = String(data.cta_label || '').trim().slice(0, 60);
  const ctaUrl = String(data.cta_url || '').trim().slice(0, 300);

  if (title.length < 3) throw new HttpError(400, 'শিরোনাম (Title) কমপক্ষে ৩ অক্ষর দিন।');
  if (message.length < 5) throw new HttpError(400, 'বার্তা (Message) কমপক্ষে ৫ অক্ষর দিন।');
  if (type !== 'info' && type !== 'update' && type !== 'warning') {
    throw new HttpError(400, "type অবশ্যই 'info', 'update' বা 'warning' হতে হবে।");
  }
  if (targetPlan !== 'all' && targetPlan !== 'free' && targetPlan !== 'pro') {
    throw new HttpError(400, "target_plan অবশ্যই 'all', 'free' বা 'pro' হতে হবে।");
  }
  if (ctaUrl && !/^https?:\/\//i.test(ctaUrl) && !ctaUrl.startsWith('/')) {
    throw new HttpError(400, 'CTA URL অবশ্যই https:// বা / দিয়ে শুরু হতে হবে।');
  }

  const res = await env.DB.prepare(
    `INSERT INTO announcements (title, message, type, target_plan, cta_label, cta_url, is_active)
     VALUES (?, ?, ?, ?, ?, ?, 1)`
  )
    .bind(title, message, type, targetPlan, ctaLabel || null, ctaUrl || null)
    .run();

  const noticeId = Number(res.meta?.last_row_id || 0);
  await logAdminAction(env, 'notice_created', `notice#${noticeId}`, `${type} / ${targetPlan}: ${title}`);

  return jsonResponse(
    {
      ok: true,
      id: noticeId,
      message: 'Live notice published!',
    },
    201
  );
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id') || 0);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, 'Invalid announcement id');
  }

  const del = await env.DB.prepare('DELETE FROM announcements WHERE id = ?').bind(id).run();
  if (!del.meta?.changes) {
    throw new HttpError(404, 'Announcement not found');
  }

  await logAdminAction(env, 'notice_deleted', `notice#${id}`, 'Admin deleted notice');

  return jsonResponse({ ok: true, message: 'Notice deleted' });
};
