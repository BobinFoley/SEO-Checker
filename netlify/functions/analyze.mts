import { analyzeUrl } from '../../src/server/analyzeUrl.ts';

const MAX_BODY_CHARS = 32_768;

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed. Use POST.' });
  }

  let rawBody = '';
  try {
    rawBody = await req.text();
  } catch {
    return jsonResponse(400, { error: 'Could not read request body.' });
  }

  if (rawBody.length > MAX_BODY_CHARS) {
    return jsonResponse(400, { error: 'Request payload is too large.' });
  }

  let parsed: { url?: unknown };
  try {
    parsed = rawBody ? (JSON.parse(rawBody) as { url?: unknown }) : {};
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON request body.' });
  }

  const result = await analyzeUrl(parsed?.url);
  return jsonResponse(result.status, result.body);
}
