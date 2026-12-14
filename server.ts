import express from 'express';
import path from 'path';
import { analyzeUrl } from './src/server/analyzeUrl.ts';
import { verifyFirebaseIdToken } from './src/server/verifyFirebaseToken.ts';
import { checkIpRateLimit, checkUserRateLimit } from './src/server/rateLimit.ts';

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  app.post('/api/analyze', async (req, res) => {
    const clientIp =
      (req.headers['x-forwarded-for'] as string | undefined) || req.ip || 'unknown';
    const ipCheck = checkIpRateLimit(clientIp);
    if (!ipCheck.allowed) {
      res.setHeader('Retry-After', String(ipCheck.retryAfterSec));
      return res.status(429).json({
        error: 'Too many requests from this network. Please wait a few minutes and try again.',
      });
    }

    let verifiedUser;
    try {
      verifiedUser = await verifyFirebaseIdToken(req.headers.authorization);
    } catch (authErr) {
      return res.status(401).json({
        error:
          authErr instanceof Error
            ? authErr.message
            : 'Please sign in with a verified Google account to run audits.',
      });
    }

    const userLimit = checkUserRateLimit(verifiedUser.uid, verifiedUser.email);
    res.setHeader('X-RateLimit-Limit', String(userLimit.limit15m));
    res.setHeader('X-RateLimit-Remaining', String(userLimit.remaining15m));
    if (!userLimit.allowed) {
      res.setHeader('Retry-After', String(userLimit.retryAfterSec));
      return res.status(429).json({ error: userLimit.message });
    }

    const result = await analyzeUrl(req.body?.url);
    return res.status(result.status).json(result.body);
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        return next();
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = process.env.PORT || 3000;
  app.listen(Number(port), '0.0.0.0', () => {
    console.log(`Server listening on port ${port}`);
  });
}

createServer();
