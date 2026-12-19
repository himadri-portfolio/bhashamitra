import { Env, jsonResponse, requireAdmin } from './_shared';

interface LicenseListRow {
  id: number;
  key_hash: string;
  key_last4: string | null;
  issued_to: string | null;
  issued_at: string | null;
  notes: string | null;
  revoked: number;
  redeemed_at: string | null;
  redeemed_by_email: string | null;
  key_ciphertext: string | null;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const url = new URL(request.url);
  const search = (url.searchParams.get('search') || '').trim();
  const status = (url.searchParams.get('status') || '').trim();
  const offset = Math.max(0, Number.parseInt(url.searchParams.get('offset') || '0', 10) || 0);
  const limit = Math.min(5000, Math.max(1, Number.parseInt(url.searchParams.get('limit') || '1000', 10) || 1000));

  const where: string[] = ['1=1'];
  const params: Array<string | number> = [];

  if (search !== '') {
    where.push('(lk.issued_to LIKE ? OR u.email LIKE ? OR lk.key_last4 LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  if (status === 'Revoked') {
    where.push('lk.revoked = 1');
  } else if (status === 'Redeemed') {
    where.push('lk.redeemed_by_user_id IS NOT NULL AND lk.revoked = 0');
  } else if (status === 'Issued') {
    where.push('lk.issued_to IS NOT NULL AND lk.redeemed_by_user_id IS NULL AND lk.revoked = 0');
  } else if (status === 'HashOnly') {
    where.push('lk.key_ciphertext IS NULL');
  } else if (status === 'Available') {
    where.push(
      'lk.issued_to IS NULL AND lk.redeemed_by_user_id IS NULL AND lk.revoked = 0 AND lk.key_ciphertext IS NOT NULL'
    );
  }

  const sql = `
    SELECT lk.id, lk.key_hash, lk.key_last4, lk.issued_to, lk.issued_at, lk.notes,
           lk.revoked, lk.redeemed_at, u.email AS redeemed_by_email, lk.key_ciphertext
    FROM license_keys lk
    LEFT JOIN users u ON lk.redeemed_by_user_id = u.id
    WHERE ${where.join(' AND ')}
    ORDER BY lk.id DESC
    LIMIT ? OFFSET ?
  `;

  params.push(limit, offset);

  const { results } = await env.DB.prepare(sql).bind(...params).all<LicenseListRow>();

  const licenses = results.map((row) => {
    let st = 'Available';
    if (row.revoked) st = 'Revoked';
    else if (row.redeemed_by_email) st = 'Redeemed';
    else if (row.issued_to) st = 'Issued';
    else if (row.key_ciphertext === null) st = 'HashOnly';

    return {
      id: row.id,
      masked_key: `BM-PRO-****-****-****-${row.key_last4 ?? '****'}`,
      status: st,
      issued_to: row.issued_to,
      issued_at: row.issued_at,
      redeemed_by: row.redeemed_by_email,
      redeemed_at: row.redeemed_at,
      notes: row.notes,
    };
  });

  return jsonResponse({ ok: true, licenses });
};
