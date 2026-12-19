import { Env, HttpError, decryptLicenseKey, jsonResponse, requireAdmin } from './_shared';

interface RevealRow {
  key_ciphertext: string | null;
  key_iv: string | null;
  key_tag: string | null;
  revoked: number;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id') || '0');
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, 'Invalid ID');
  }

  const row = await env.DB.prepare(
    'SELECT key_ciphertext, key_iv, key_tag, revoked FROM license_keys WHERE id = ? LIMIT 1'
  )
    .bind(id)
    .first<RevealRow>();

  if (!row) {
    throw new HttpError(400, 'License not found');
  }
  if (!row.key_ciphertext || !row.key_iv || !row.key_tag) {
    throw new HttpError(400, 'This is a legacy HashOnly key and cannot be revealed.');
  }

  const plaintext = await decryptLicenseKey(
    row.key_ciphertext,
    row.key_iv,
    row.key_tag,
    env.LICENSE_ENC_KEY
  );

  return jsonResponse({
    id,
    key: plaintext,
    revoked: Boolean(row.revoked),
  });
};
