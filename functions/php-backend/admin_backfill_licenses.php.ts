import {
  Env,
  HttpError,
  encryptLicenseKey,
  jsonResponse,
  readJsonBody,
  requireAdmin,
  sha256Hex,
} from './_shared';

interface BackfillBody {
  keys?: string[];
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const data = await readJsonBody<BackfillBody>(request);
  const keys = Array.isArray(data.keys) ? data.keys : [];
  if (keys.length === 0) {
    throw new HttpError(400, 'No keys provided');
  }

  let matched = 0;
  let missing = 0;
  let skipped = 0;

  const updates: D1PreparedStatement[] = [];

  for (const rawKey of keys) {
    const key = String(rawKey || '').trim();
    if (!key) continue;

    const hash = await sha256Hex(key);
    const row = await env.DB.prepare(
      'SELECT id, key_ciphertext FROM license_keys WHERE key_hash = ? LIMIT 1'
    )
      .bind(hash)
      .first<{ id: number; key_ciphertext: string | null }>();

    if (!row) {
      missing++;
      continue;
    }
    if (row.key_ciphertext !== null) {
      skipped++;
      continue;
    }

    const enc = await encryptLicenseKey(key, env.LICENSE_ENC_KEY);
    updates.push(
      env.DB.prepare(
        'UPDATE license_keys SET key_ciphertext = ?, key_iv = ?, key_tag = ?, key_last4 = ? WHERE id = ?'
      ).bind(enc.ciphertextB64, enc.ivB64, enc.tagB64, enc.last4, row.id)
    );
    matched++;
  }

  if (updates.length > 0) {
    await env.DB.batch(updates);
  }

  return jsonResponse({
    requested: keys.length,
    matched_updated: matched,
    missing,
    skipped_already_encrypted: skipped,
  });
};
