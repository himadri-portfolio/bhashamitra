import {
  Env,
  HttpError,
  encryptLicenseKey,
  generatePlainLicenseKey,
  jsonResponse,
  readJsonBody,
  requireAdmin,
  sha256Hex,
} from './_shared';

interface GenerateBody {
  count?: number;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const data = await readJsonBody<GenerateBody>(request);
  const count = Number(data.count || 0);

  if (!Number.isInteger(count) || count <= 0 || count > 5000) {
    throw new HttpError(400, 'সঠিক সংখ্যা (১-৫০০০) দিন।');
  }

  const generated: Array<{
    key: string;
    hash: string;
    ciphertextB64: string;
    ivB64: string;
    tagB64: string;
    last4: string;
  }> = [];

  const seen = new Set<string>();
  const maxAttempts = count * 10;
  let attempts = 0;

  while (generated.length < count && attempts < maxAttempts) {
    attempts++;
    const key = generatePlainLicenseKey();
    if (seen.has(key)) continue;
    seen.add(key);

    const [hash, enc] = await Promise.all([
      sha256Hex(key),
      encryptLicenseKey(key, env.LICENSE_ENC_KEY),
    ]);
    generated.push({ key, hash, ...enc });
  }

  const ROWS_PER_INSERT = 15; // 15 * 5 = 75 bound params (safe under D1's 100-param limit)
  const statements: D1PreparedStatement[] = [];

  for (let i = 0; i < generated.length; i += ROWS_PER_INSERT) {
    const chunk = generated.slice(i, i + ROWS_PER_INSERT);
    const placeholders = chunk.map(() => '(?, ?, ?, ?, ?)').join(', ');
    const params: string[] = [];
    for (const item of chunk) {
      params.push(item.hash, item.ciphertextB64, item.ivB64, item.tagB64, item.last4);
    }
    statements.push(
      env.DB.prepare(
        `INSERT OR IGNORE INTO license_keys (key_hash, key_ciphertext, key_iv, key_tag, key_last4) VALUES ${placeholders}`
      ).bind(...params)
    );
  }

  const results = await env.DB.batch(statements);
  const insertedCount = results.reduce((sum, r) => sum + (r.meta?.changes || 0), 0);

  return jsonResponse({
    message: 'Keys generated successfully',
    inserted: insertedCount,
    keys: generated.map((g) => g.key),
  });
};
