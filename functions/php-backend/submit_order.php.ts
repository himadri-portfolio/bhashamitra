import {
  Env,
  HttpError,
  isValidEmail,
  jsonResponse,
  readJsonBody,
} from './_shared';

interface SubmitOrderBody {
  name?: string;
  email?: string;
  payment_method?: string;
  sender_last4?: string;
  trx_id?: string;
  customer_note?: string;
}

const BENGALI_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function normalizeDigits(input: string): string {
  return input.replace(/[০-৯]/g, (d) => BENGALI_DIGITS[d] ?? d);
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const data = await readJsonBody<SubmitOrderBody>(request);

  const name = String(data.name || '').trim();
  const email = String(data.email || '').trim().toLowerCase();
  const method = String(data.payment_method || '').trim().toLowerCase();
  const senderLast4 = normalizeDigits(String(data.sender_last4 || '').trim());
  const trxId = normalizeDigits(String(data.trx_id || '').trim()).toUpperCase();
  const customerNote = String(data.customer_note || '').trim().slice(0, 300);

  if (name.length < 2 || name.length > 100) {
    throw new HttpError(400, 'অনুগ্রহ করে আপনার সঠিক নাম লিখুন (কমপক্ষে ২ অক্ষর)।');
  }
  if (!isValidEmail(email)) {
    throw new HttpError(400, 'সঠিক ইমেইল ঠিকানা দিন।');
  }
  if (method !== 'bkash' && method !== 'nagad') {
    throw new HttpError(400, 'পেমেন্ট মাধ্যম হিসেবে bKash বা Nagad সিলেক্ট করুন।');
  }
  if (!/^\d{4}$/.test(senderLast4)) {
    throw new HttpError(400, 'যে নম্বর থেকে টাকা পাঠিয়েছেন তার শেষ ৪টি ডিজিট দিন (যেমন: 4521)।');
  }
  if (!/^[A-Z0-9]{6,32}$/.test(trxId)) {
    throw new HttpError(400, 'সঠিক ট্রানজ্যাকশন আইডি (TrxID) দিন (৬-৩২ অক্ষর/সংখ্যা, স্পেস ছাড়া)।');
  }

  const existingTrx = await env.DB.prepare(
    'SELECT id, status FROM payment_orders WHERE trx_id = ? LIMIT 1'
  )
    .bind(trxId)
    .first<{ id: number; status: string }>();

  if (existingTrx) {
    if (existingTrx.status === 'approved') {
      throw new HttpError(409, 'এই ট্রানজ্যাকশন আইডি (TrxID)-টি ইতিমধ্যেই যাচাই ও অনুমোদিত হয়েছে।');
    }
    if (existingTrx.status === 'pending') {
      throw new HttpError(409, 'এই ট্রানজ্যাকশন আইডি (TrxID) দিয়ে আগেই আবেদন জমা দেওয়া হয়েছে (যাচাইয়ের অপেক্ষায়)।');
    }
    throw new HttpError(409, 'এই ট্রানজ্যাকশন আইডি (TrxID) আগে ব্যবহৃত হয়েছে। সহায়তার জন্য support@bhashamitra.top-এ জানান।');
  }

  const pendingRow = await env.DB.prepare(
    "SELECT COUNT(*) AS cnt FROM payment_orders WHERE email = ? AND status = 'pending'"
  )
    .bind(email)
    .first<{ cnt: number }>();

  if ((pendingRow?.cnt || 0) >= 3) {
    throw new HttpError(429, 'আপনার একাধিক আবেদন ইতিমধ্যেই যাচাইয়ের অপেক্ষায় রয়েছে। অনুগ্রহ করে অপেক্ষা করুন।');
  }

  const res = await env.DB.prepare(
    `INSERT INTO payment_orders (name, email, payment_method, sender_last4, trx_id, amount, customer_note)
     VALUES (?, ?, ?, ?, ?, 499, ?)`
  )
    .bind(name, email, method, senderLast4, trxId, customerNote || null)
    .run();

  const orderId = Number(res.meta?.last_row_id || 0);

  return jsonResponse(
    {
      ok: true,
      order_id: orderId,
      trx_id: trxId,
      message: `ধন্যবাদ! আপনার পেমেন্ট তথ্য (Order #${orderId}) সফলভাবে জমা হয়েছে। যাচাই সম্পন্ন হলে দ্রুত আপনার প্রো প্ল্যান ও লাইসেন্স কি পাঠানো হবে।`,
    },
    201
  );
};
