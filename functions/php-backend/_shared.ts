export interface Env {
  DB: D1Database;
  ADMIN_API_KEY: string;
  LICENSE_ENC_KEY: string;
  CORS_ALLOWED_ORIGINS?: string;
  PASSWORD_PEPPER?: string;
}

export type PagesContext = EventContext<Env, any, Record<string, unknown>>;

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  plan: 'free' | 'pro';
}

const DEFAULT_ALLOWED_ORIGINS = 'https://bhashamitra.top,https://localhost:3000';
const PBKDF2_ITERATIONS = 100_000; // Cloudflare Workers WebCrypto cap is 100,000

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export async function readJsonBody<T = Record<string, unknown>>(request: Request): Promise<T> {
  const raw = await request.text();
  if (!raw) return {} as T;
  try {
    const parsed = JSON.parse(raw);
    return (parsed && typeof parsed === 'object' ? parsed : {}) as T;
  } catch {
    throw new HttpError(400, 'Invalid JSON');
  }
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getAllowedOrigins(request: Request, env: Env): string[] {
  const configured = (env.CORS_ALLOWED_ORIGINS || DEFAULT_ALLOWED_ORIGINS)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const reqOrigin = new URL(request.url).origin;
  if (!configured.includes(reqOrigin)) {
    configured.push(reqOrigin);
  }
  return configured;
}

function getBearerToken(request: Request): string {
  const auth = request.headers.get('Authorization') || '';
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const aBytes = textEncoder.encode(a);
  const bBytes = textEncoder.encode(b);
  if (aBytes.length !== bBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

export function requireAdmin(request: Request, env: Env): void {
  const adminKey = env.ADMIN_API_KEY || '';
  if (!adminKey) {
    throw new HttpError(500, 'Server misconfigured: ADMIN_API_KEY missing');
  }

  const bearer = getBearerToken(request);
  const legacy = request.headers.get('x-admin-secret') || request.headers.get('X-Admin-Secret') || '';
  const provided = bearer || legacy;

  if (!provided) {
    throw new HttpError(401, 'Unauthorized: admin token missing');
  }
  if (!timingSafeEqualStr(adminKey, provided)) {
    throw new HttpError(403, 'Access Denied');
  }
}

export async function requireUser(request: Request, env: Env): Promise<AuthUser> {
  const token = getBearerToken(request);
  if (!token) {
    throw new HttpError(401, 'Unauthorized: please login again');
  }

  const row = await env.DB.prepare(
    `SELECT id, name, email, plan
     FROM users
     WHERE session_token = ? AND token_expires_at > datetime('now')
     LIMIT 1`
  )
    .bind(token)
    .first<AuthUser>();

  if (!row) {
    throw new HttpError(401, 'Unauthorized: please login again');
  }
  return row;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function randomHex(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', textEncoder.encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * PBKDF2-HMAC-SHA256 password hashing (native C++ WebCrypto, ~2-5ms CPU).
 * Format: pbkdf2_sha256$100000$<salt_b64>$<hash_b64>
 */
export async function hashPassword(password: string, pepper = ''): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const derived = await derivePbkdf2Bits(password + pepper, salt, PBKDF2_ITERATIONS);
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${bytesToBase64(salt)}$${bytesToBase64(derived)}`;
}

async function derivePbkdf2Bits(secret: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return new Uint8Array(bits);
}

export function isLegacyBcryptHash(storedHash: string): boolean {
  return /^\$2[aby]\$\d{2}\$/.test(storedHash);
}

export async function verifyPassword(
  password: string,
  storedHash: string,
  pepper = ''
): Promise<'ok' | 'invalid' | 'legacy_bcrypt'> {
  if (isLegacyBcryptHash(storedHash)) {
    return 'legacy_bcrypt';
  }

  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') {
    return 'invalid';
  }

  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > PBKDF2_ITERATIONS) {
    return 'invalid';
  }

  const salt = base64ToBytes(parts[2]);
  const expected = base64ToBytes(parts[3]);
  const actual = await derivePbkdf2Bits(password + pepper, salt, iterations);

  if (actual.length !== expected.length) return 'invalid';
  let diff = 0;
  for (let i = 0; i < actual.length; i++) {
    diff |= actual[i] ^ expected[i];
  }
  return diff === 0 ? 'ok' : 'invalid';
}

async function importLicenseAesKey(encKeyBase64: string): Promise<CryptoKey> {
  if (!encKeyBase64) {
    throw new HttpError(500, 'LICENSE_ENC_KEY is missing');
  }
  const raw = base64ToBytes(encKeyBase64);
  if (raw.length !== 32) {
    throw new HttpError(500, 'Invalid LICENSE_ENC_KEY length');
  }
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

/**
 * Encrypt plaintext key with AES-256-GCM.
 * Splits ciphertext and 16-byte auth tag to stay binary-compatible with PHP openssl_encrypt columns.
 */
export async function encryptLicenseKey(
  plaintext: string,
  encKeyBase64: string
): Promise<{ ciphertextB64: string; ivB64: string; tagB64: string; last4: string }> {
  const aesKey = await importLicenseAesKey(encKeyBase64);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);

  const encryptedBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, tagLength: 128 },
    aesKey,
    textEncoder.encode(plaintext)
  );
  const full = new Uint8Array(encryptedBuf);
  const ciphertext = full.slice(0, full.length - 16);
  const tag = full.slice(full.length - 16);

  return {
    ciphertextB64: bytesToBase64(ciphertext),
    ivB64: bytesToBase64(iv),
    tagB64: bytesToBase64(tag),
    last4: plaintext.slice(-8),
  };
}

export async function decryptLicenseKey(
  ciphertextB64: string,
  ivB64: string,
  tagB64: string,
  encKeyBase64: string
): Promise<string> {
  const aesKey = await importLicenseAesKey(encKeyBase64);
  const ciphertext = base64ToBytes(ciphertextB64);
  const iv = base64ToBytes(ivB64);
  const tag = base64ToBytes(tagB64);

  const combined = new Uint8Array(ciphertext.length + tag.length);
  combined.set(ciphertext, 0);
  combined.set(tag, ciphertext.length);

  try {
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, tagLength: 128 },
      aesKey,
      combined
    );
    return textDecoder.decode(plainBuf);
  } catch {
    throw new HttpError(400, 'Decryption failed. Check LICENSE_ENC_KEY.');
  }
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const LICENSE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Generate a single BM-PRO-XXXX-XXXX-XXXX-XXXX license key. */
export function generatePlainLicenseKey(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const parts: string[] = [];
  for (let i = 0; i < 4; i++) {
    let part = '';
    for (let j = 0; j < 4; j++) {
      part += LICENSE_ALPHABET[bytes[i * 4 + j] & 31];
    }
    parts.push(part);
  }
  return `BM-PRO-${parts.join('-')}`;
}

export async function logAdminAction(
  env: Env,
  action: string,
  target?: string | null,
  details?: string | null
): Promise<void> {
  try {
    await env.DB.prepare(
      'INSERT INTO admin_audit_logs (action, target, details) VALUES (?, ?, ?)'
    )
      .bind(
        action.slice(0, 80),
        target ? target.slice(0, 180) : null,
        details ? details.slice(0, 400) : null
      )
      .run();
  } catch {
    // Non-blocking audit logging
  }
}
