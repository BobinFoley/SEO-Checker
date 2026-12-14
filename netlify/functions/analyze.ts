import type { Config } from '@netlify/functions';
import { analyzeRequest } from '../../src/server/analyze';

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed.' }, { status: 405 });
  }
  const raw = await req.text();
  if (raw.length > 32 * 1024) {
    return Response.json({ error: 'Request body too large.' }, { status: 413 });
  }
  let body: unknown = {};
  try {
    body = raw ? JSON.parse(raw) : {};
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }
  const result = await analyzeRequest(body);
  return Response.json(result.body, { status: result.status });
};

export const config: Config = {
  path: '/api/analyze',
};
