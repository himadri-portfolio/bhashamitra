import { Env, HttpError, jsonResponse, logAdminAction, readJsonBody, requireAdmin } from './_shared';

interface IssueBody {
  id?: number;
  revoked?: boolean;
  issued_to?: string;
  notes?: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const data = await readJsonBody<IssueBody>(request);
  const id = Number(data.id || 0);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, 'Invalid ID');
  }

  if (data.revoked !== undefined) {
    const revoked = data.revoked ? 1 : 0;
    await env.DB.prepare('UPDATE license_keys SET revoked = ? WHERE id = ?').bind(revoked, id).run();
    await logAdminAction(
      env,
      revoked ? 'license_revoked' : 'license_unrevoked',
      `license#${id}`,
      `revoked=${revoked}`
    );
    return jsonResponse({ message: revoked ? 'Key revoked' : 'Key un-revoked' });
  }

  const issuedTo = String(data.issued_to || '').trim();
  const notes = String(data.notes || '').trim();
  if (!issuedTo) {
    throw new HttpError(400, 'Customer email/name is required to issue.');
  }

  const row = await env.DB.prepare('SELECT redeemed_by_user_id FROM license_keys WHERE id = ? LIMIT 1')
    .bind(id)
    .first<{ redeemed_by_user_id: number | null }>();

  if (row && row.redeemed_by_user_id !== null) {
    throw new HttpError(400, 'এই কি-টি ইতিমধ্যেই রিডিম করা হয়েছে।');
  }

  await env.DB.prepare(
    "UPDATE license_keys SET issued_to = ?, issued_at = datetime('now'), notes = ? WHERE id = ?"
  )
    .bind(issuedTo, notes, id)
    .run();

  await logAdminAction(env, 'license_issued', issuedTo, `license#${id}${notes ? ` (${notes})` : ''}`);

  return jsonResponse({ message: `License issued to ${issuedTo}` });
};
