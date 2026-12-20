import {
  Env,
  HttpError,
  decryptLicenseKey,
  encryptLicenseKey,
  generatePlainLicenseKey,
  jsonResponse,
  logAdminAction,
  readJsonBody,
  requireAdmin,
  sha256Hex,
} from './_shared';

interface ProcessOrderBody {
  orderId?: number;
  action?: string;
  adminNote?: string;
}

interface OrderRecord {
  id: number;
  name: string;
  email: string;
  payment_method: 'bkash' | 'nagad';
  sender_last4: string;
  trx_id: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
}

interface AvailableLicenseRow {
  id: number;
  key_ciphertext: string;
  key_iv: string;
  key_tag: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  requireAdmin(request, env);

  const data = await readJsonBody<ProcessOrderBody>(request);
  const orderId = Number(data.orderId || 0);
  const action = String(data.action || '').trim().toLowerCase();
  const adminNote = String(data.adminNote || '').trim().slice(0, 300);

  if (!Number.isInteger(orderId) || orderId <= 0) {
    throw new HttpError(400, 'Invalid orderId');
  }
  if (action !== 'approve' && action !== 'reject') {
    throw new HttpError(400, "Action must be 'approve' or 'reject'");
  }

  const order = await env.DB.prepare(
    'SELECT id, name, email, payment_method, sender_last4, trx_id, amount, status FROM payment_orders WHERE id = ? LIMIT 1'
  )
    .bind(orderId)
    .first<OrderRecord>();

  if (!order) {
    throw new HttpError(404, 'Order not found');
  }
  if (order.status !== 'pending') {
    throw new HttpError(400, `এই অর্ডারটি ইতিমধ্যেই ${order.status} অবস্থায় রয়েছে।`);
  }

  if (action === 'reject') {
    const upd = await env.DB.prepare(
      `UPDATE payment_orders
       SET status = 'rejected', admin_note = ?, processed_at = datetime('now')
       WHERE id = ? AND status = 'pending'`
    )
      .bind(adminNote || 'Rejected by admin', orderId)
      .run();

    if (!upd.meta?.changes) {
      throw new HttpError(409, 'Order was already processed');
    }
    await logAdminAction(
      env,
      'order_rejected',
      order.email,
      `order#${orderId}, TrxID=${order.trx_id}${adminNote ? `, note=${adminNote}` : ''}`
    );
    return jsonResponse({ ok: true, order_id: orderId, status: 'rejected', message: 'Order rejected' });
  }

  // Approve: get an available key, or mint a fresh one if pool is empty
  let licenseId: number;
  let plainKey: string;

  const avail = await env.DB.prepare(
    `SELECT id, key_ciphertext, key_iv, key_tag
     FROM license_keys
     WHERE issued_to IS NULL AND redeemed_by_user_id IS NULL AND revoked = 0
       AND key_ciphertext IS NOT NULL AND key_iv IS NOT NULL AND key_tag IS NOT NULL
     ORDER BY id ASC
     LIMIT 1`
  ).first<AvailableLicenseRow>();

  if (avail) {
    licenseId = avail.id;
    plainKey = await decryptLicenseKey(avail.key_ciphertext, avail.key_iv, avail.key_tag, env.LICENSE_ENC_KEY);
  } else {
    plainKey = generatePlainLicenseKey();
    const [hash, enc] = await Promise.all([
      sha256Hex(plainKey),
      encryptLicenseKey(plainKey, env.LICENSE_ENC_KEY),
    ]);
    const ins = await env.DB.prepare(
      'INSERT INTO license_keys (key_hash, key_ciphertext, key_iv, key_tag, key_last4) VALUES (?, ?, ?, ?, ?)'
    )
      .bind(hash, enc.ciphertextB64, enc.ivB64, enc.tagB64, enc.last4)
      .run();
    licenseId = Number(ins.meta?.last_row_id || 0);
  }

  const existingUser = await env.DB.prepare(
    'SELECT id, plan FROM users WHERE email = ? LIMIT 1'
  )
    .bind(order.email)
    .first<{ id: number; plan: 'free' | 'pro' }>();

  const noteText = `${order.payment_method.toUpperCase()} TrxID: ${order.trx_id} (****${order.sender_last4}, Order #${order.id})${adminNote ? ' | ' + adminNote : ''}`;

  const statements: D1PreparedStatement[] = [];

  if (existingUser) {
    statements.push(
      env.DB.prepare(
        `UPDATE license_keys
         SET issued_to = ?, issued_at = datetime('now'), notes = ?,
             redeemed_by_user_id = ?, redeemed_at = datetime('now')
         WHERE id = ? AND redeemed_by_user_id IS NULL AND revoked = 0`
      ).bind(order.email, noteText, existingUser.id, licenseId)
    );
    statements.push(
      env.DB.prepare(
        `UPDATE users
         SET plan = 'pro', pro_activated_at = COALESCE(pro_activated_at, datetime('now'))
         WHERE id = ?`
      ).bind(existingUser.id)
    );
  } else {
    statements.push(
      env.DB.prepare(
        `UPDATE license_keys
         SET issued_to = ?, issued_at = datetime('now'), notes = ?
         WHERE id = ? AND issued_to IS NULL AND redeemed_by_user_id IS NULL AND revoked = 0`
      ).bind(order.email, noteText, licenseId)
    );
  }

  statements.push(
    env.DB.prepare(
      `UPDATE payment_orders
       SET status = 'approved', issued_license_id = ?, user_id = ?, admin_note = ?, processed_at = datetime('now')
       WHERE id = ? AND status = 'pending'`
    ).bind(licenseId, existingUser ? existingUser.id : null, adminNote || null, orderId)
  );

  const batchRes = await env.DB.batch(statements);
  const licChanged = batchRes[0]?.meta?.changes || 0;
  const orderChanged = batchRes[batchRes.length - 1]?.meta?.changes || 0;

  if (!licChanged || !orderChanged) {
    throw new HttpError(409, 'অর্ডার বা লাইসেন্স কি একই সময়ে অন্যত্র ব্যবহৃত হয়েছে—অনুগ্রহ করে রিফ্রেশ করে আবার চেষ্টা করুন।');
  }

  await logAdminAction(
    env,
    'order_approved',
    order.email,
    `order#${orderId}, TrxID=${order.trx_id}, license#${licenseId}, autoPro=${Boolean(existingUser)}`
  );

  return jsonResponse({
    ok: true,
    order_id: orderId,
    status: 'approved',
    license_id: licenseId,
    license_key: plainKey,
    auto_activated_user: Boolean(existingUser),
    customer_name: order.name,
    customer_email: order.email,
    trx_id: order.trx_id,
    message: existingUser
      ? `Order #${orderId} অনুমোদিত এবং ${order.email}-এর অ্যাকাউন্ট সরাসরি PRO করা হয়েছে!`
      : `Order #${orderId} অনুমোদিত ও লাইসেন্স কি ইস্যু হয়েছে!`,
  });
};
