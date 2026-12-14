import { analyzeUrl } from '../../src/server/analyzeUrl.ts';
import { verifyFirebaseIdToken } from '../../src/server/verifyFirebaseToken.ts';
import { checkIpRateLimit, checkUserRateLimit } from '../../src/server/rateLimit.ts';

const MAX_BODY_CHARS = 32_768;

function jsonResponse(
  status: number,
  body: unknown,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed. Use POST.' });
  }

  const clientIp =
    req.headers.get('x-nf-client-connection-ip') ||
    req.headers.get('x-forwarded-for') ||
    'unknown';

  const ipCheck = checkIpRateLimit(clientIp);
  if (!ipCheck.allowed) {
    return jsonResponse(
      429,
      { error: 'Too many requests from this network. Please wait a few minutes and try again.' },
      { 'Retry-After': String(ipCheck.retryAfterSec) }
    );
  }

  let verifiedUser;
  try {
    verifiedUser = await verifyFirebaseIdToken(req.headers.get('authorization'));
  } catch (authErr) {
    return jsonResponse(401, {
      error:
        authErr instanceof Error
          ? authErr.message
          : 'Please sign in with a verified Google account to run audits.',
    });
  }

  const userLimit = checkUserRateLimit(verifiedUser.uid, verifiedUser.email);
  const rateHeaders: Record<string, string> = {
    'X-RateLimit-Limit': String(userLimit.limit15m),
    'X-RateLimit-Remaining': String(userLimit.remaining15m),
  };

  if (!userLimit.allowed) {
    return jsonResponse(
      429,
      { error: userLimit.message },
      { ...rateHeaders, 'Retry-After': String(userLimit.retryAfterSec) }
    );
  }

  let rawBody = '';
  try {
    rawBody = await req.text();
  } catch {
    return jsonResponse(400, { error: 'Could not read request body.' }, rateHeaders);
  }

  if (rawBody.length > MAX_BODY_CHARS) {
    return jsonResponse(400, { error: 'Request payload is too large.' }, rateHeaders);
  }

  let parsed: { url?: unknown };
  try {
    parsed = rawBody ? (JSON.parse(rawBody) as { url?: unknown }) : {};
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON request body.' }, rateHeaders);
  }

  const result = await analyzeUrl(parsed?.url);
  return jsonResponse(result.status, result.body, rateHeaders);
}
