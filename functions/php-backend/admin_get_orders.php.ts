import { Env, jsonResponse, requireAdmin } from './_shared';

interface OrderRow {
  id: number;
  name: string;
  email: string;
  payment_method: 'bkash' | 'nagad';
  sender_last4: string;
  trx_id: string;
  amount: number;
  customer_note: string | null;
  status: 'pending' | 'approved' | 'rejected';
  issued_license_id: number | null;
  user_id: number | null;
  admin_note: string | null;
  created_at: string;
  processed_at: string | null;
  key_last4: string | null;
  existing_user_id: number | null;
  existing_user_plan: 'free' | 'pro' | null;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const url = new URL(request.url);
  const status = (url.searchParams.get('status') || '').trim();
  const search = (url.searchParams.get('search') || '').trim();
  const limit = Math.min(500, Math.max(1, Number.parseInt(url.searchParams.get('limit') || '200', 10) || 200));

  const where: string[] = ['1=1'];
  const params: Array<string | number> = [];

  if (status === 'pending' || status === 'approved' || status === 'rejected') {
    where.push('po.status = ?');
    params.push(status);
  }
  if (search !== '') {
    where.push('(po.name LIKE ? OR po.email LIKE ? OR po.trx_id LIKE ? OR po.sender_last4 LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }

  const ordersQuery = env.DB.prepare(
    `SELECT po.*, lk.key_last4,
            u.id AS existing_user_id, u.plan AS existing_user_plan
     FROM payment_orders po
     LEFT JOIN license_keys lk ON po.issued_license_id = lk.id
     LEFT JOIN users u ON u.email = po.email
     WHERE ${where.join(' AND ')}
     ORDER BY CASE WHEN po.status = 'pending' THEN 0 ELSE 1 END, po.id DESC
     LIMIT ?`
  ).bind(...params, limit);

  const countsQuery = env.DB.prepare(
    `SELECT
       SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
       SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_count,
       SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected_count
     FROM payment_orders`
  );

  const [ordersRes, countsRes] = await env.DB.batch([ordersQuery, countsQuery]);
  const results = (ordersRes.results || []) as OrderRow[];
  const countsRow = ((countsRes.results || [])[0] || {}) as {
    pending_count?: number;
    approved_count?: number;
    rejected_count?: number;
  };

  return jsonResponse({
    ok: true,
    counts: {
      pending: Number(countsRow.pending_count || 0),
      approved: Number(countsRow.approved_count || 0),
      rejected: Number(countsRow.rejected_count || 0),
    },
    orders: results.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      payment_method: r.payment_method,
      sender_last4: r.sender_last4,
      trx_id: r.trx_id,
      amount: r.amount,
      customer_note: r.customer_note,
      status: r.status,
      issued_license_id: r.issued_license_id,
      masked_key: r.key_last4 ? `BM-PRO-****-****-****-${r.key_last4}` : null,
      existing_user_id: r.existing_user_id,
      existing_user_plan: r.existing_user_plan,
      admin_note: r.admin_note,
      created_at: r.created_at,
      processed_at: r.processed_at,
    })),
  });
};
