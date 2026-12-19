import { Env, HttpError, getAllowedOrigins, jsonResponse } from './_shared';

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env, next } = context;
  const origin = request.headers.get('Origin') || '';
  const allowedOrigins = getAllowedOrigins(request, env);

  if (origin && !allowedOrigins.includes(origin)) {
    return jsonResponse({ message: 'CORS blocked: Origin not allowed' }, 403);
  }

  const corsHeaders = new Headers();
  if (origin) {
    corsHeaders.set('Access-Control-Allow-Origin', origin);
    corsHeaders.set('Vary', 'Origin');
  }
  corsHeaders.set('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  corsHeaders.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Admin-Secret, x-admin-secret');
  corsHeaders.set('Access-Control-Max-Age', '86400');

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  let response: Response;
  try {
    response = await next();
  } catch (err) {
    if (err instanceof HttpError) {
      response = jsonResponse({ message: err.message }, err.status);
    } else {
      console.error('Unhandled function error:', err);
      response = jsonResponse({ message: 'সার্ভার এরর।' }, 500);
    }
  }

  const mergedHeaders = new Headers(response.headers);
  corsHeaders.forEach((value, key) => mergedHeaders.set(key, value));

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: mergedHeaders,
  });
};
