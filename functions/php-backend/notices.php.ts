import { Env, jsonResponse } from './_shared';

interface AnnouncementRow {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'update' | 'warning';
  target_plan: 'all' | 'free' | 'pro';
  cta_label: string | null;
  cta_url: string | null;
  created_at: string;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const plan = (url.searchParams.get('plan') || '').trim().toLowerCase();

  let sql = `
    SELECT id, title, message, type, target_plan, cta_label, cta_url, created_at
    FROM announcements
    WHERE is_active = 1
  `;
  const params: string[] = [];

  if (plan === 'free' || plan === 'pro') {
    sql += " AND (target_plan = 'all' OR target_plan = ?)";
    params.push(plan);
  }

  sql += ' ORDER BY id DESC LIMIT 10';

  const { results } = await env.DB.prepare(sql).bind(...params).all<AnnouncementRow>();

  return jsonResponse({
    ok: true,
    notices: results || [],
  });
};
