import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import * as cheerio from 'cheerio';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function createServer() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.post('/api/analyze', async (req, res) => {
    try {
      const { url } = req.body;
      if (!url) {
        return res.status(400).json({ error: 'URL is required' });
      }

      let targetUrl = url;
      if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
        targetUrl = 'https://' + targetUrl;
      }

      const response = await fetch(targetUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; SEO-Bot/1.0)'
        }
      });
      const html = await response.text();
      const $ = cheerio.load(html);

      const title = $('title').text().trim() || 'Missing';
      const description = $('meta[name="description"]').attr('content')?.trim() || 'Missing';
      const canonical = $('link[rel="canonical"]').attr('href')?.trim() || 'Missing';
      const robotsTag = $('meta[name="robots"]').attr('content')?.trim() || 'Missing';
      const xRobotsTag = response.headers.get('x-robots-tag') || 'Missing';

      // Headings
      const headings: { level: string; text: string }[] = [];
      $('h1, h2, h3, h4, h5, h6').each((_, el) => {
        headings.push({
          level: el.tagName.toLowerCase(),
          text: $(el).text().trim()
        });
      });

      // Links
      const baseUrl = new URL(targetUrl);
      let internalLinks = 0;
      let externalLinks = 0;
      $('a[href]').each((_, el) => {
        try {
          const href = $(el).attr('href');
          if (!href || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
          const linkUrl = new URL(href, baseUrl.origin);
          if (linkUrl.hostname === baseUrl.hostname) {
            internalLinks++;
          } else {
            externalLinks++;
          }
        } catch (e) {
          // ignore invalid
        }
      });
      const links = { total: $('a').length, internal: internalLinks, external: externalLinks };

      // Images
      const images = {
        total: $('img').length,
        missingAlt: $('img:not([alt]), img[alt=""]').length
      };

      // Schema
      const schema: any[] = [];
      $('script[type="application/ld+json"]').each((_, el) => {
        try {
          schema.push(JSON.parse($(el).html() || '{}'));
        } catch (e) {}
      });

      // Social
      const social = { og: {} as Record<string, string>, twitter: {} as Record<string, string> };
      $('meta[property^="og:"]').each((_, el) => {
        const prop = $(el).attr('property');
        if (prop) social.og[prop.replace('og:', '')] = $(el).attr('content') || '';
      });
      $('meta[name^="twitter:"]').each((_, el) => {
        const name = $(el).attr('name');
        if (name) social.twitter[name.replace('twitter:', '')] = $(el).attr('content') || '';
      });

      // Advanced
      const advanced = {
        lang: $('html').attr('lang') || 'Missing',
        charset: $('meta[charset]').attr('charset') || $('meta[http-equiv="Content-Type"]').attr('content') || 'Missing',
        viewport: $('meta[name="viewport"]').attr('content') || 'Missing',
        favicon: $('link[rel="icon"], link[rel="shortcut icon"]').attr('href') || 'Missing'
      };

      res.json({
        url: targetUrl,
        title,
        description,
        canonical,
        robotsTag,
        xRobotsTag,
        headings,
        links,
        images,
        schema,
        social,
        advanced,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to analyze URL. The server might not allow automated requests.' });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, '../dist/index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  }

  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}

createServer();
