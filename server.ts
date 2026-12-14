import express from 'express';
import * as cheerio from 'cheerio';
import path from 'path';
import dns from 'dns/promises';
import net from 'net';
import type { HeadingItem, HeadingLevel, ImageItem, KeywordItem, LinkItem, SchemaSummary } from './src/types/seo.ts';

const MAX_URL_LENGTH = 2048;
const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 12000;
const AUX_TIMEOUT_MS = 3500;
const MAX_HTML_BYTES = 3 * 1024 * 1024; // 3 MB

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'you', 'your', 'are', 'from',
  'have', 'has', 'was', 'were', 'will', 'can', 'not', 'but', 'all', 'our',
  'more', 'about', 'into', 'out', 'they', 'their', 'what', 'when', 'where',
  'which', 'who', 'how', 'why', 'its', 'also', 'than', 'then', 'them', 'these',
  'those', 'been', 'being', 'over', 'such', 'only', 'just', 'like', 'make',
  'most', 'some', 'very', 'well', 'use', 'used', 'using', 'get', 'new', 'one',
  'two', 'may', 'see', 'any', 'each', 'other', 'here', 'there', 'now', 'way',
  'skip', 'menu', 'home', 'search', 'close', 'open', 'learn', 'read', 'view',
  'click', 'cookie', 'cookies', 'privacy', 'terms', 'policy', 'copyright',
]);

function isPrivateOrReservedIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && (parts[2] === 0 || parts[2] === 2)) return true; // 192.0.0.0/24, TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmark
  if (a === 198 && b === 51 && parts[2] === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && parts[2] === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.toLowerCase().trim();
  const version = net.isIP(normalized);
  if (version === 4) {
    return isPrivateOrReservedIPv4(normalized);
  }
  if (version === 6) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('::ffff:')) {
      const mapped = normalized.slice('::ffff:'.length);
      if (net.isIP(mapped) === 4) {
        return isPrivateOrReservedIPv4(mapped);
      }
      return true;
    }
    const firstHextet = parseInt(normalized.split(':')[0] || '0', 16);
    if (Number.isNaN(firstHextet)) return true;
    // fc00::/7 (unique local), fe80::/10 (link-local), ff00::/8 (multicast), 100::/64
    if ((firstHextet & 0xfe00) === 0xfc00) return true;
    if ((firstHextet & 0xffc0) === 0xfe80) return true;
    if ((firstHextet & 0xff00) === 0xff00) return true;
    if (firstHextet === 0x0100) return true;
    return false;
  }
  return true;
}

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal' ||
    host === 'metadata'
  ) {
    return true;
  }
  if (net.isIP(host)) {
    return isPrivateOrReservedIp(host);
  }
  return false;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  if (typeof rawUrl !== 'string') {
    throw new Error('URL must be a text value.');
  }
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) {
    throw new Error('Please enter a valid URL under 2,048 characters.');
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
      throw new Error('Only HTTP and HTTPS web URLs can be analyzed.');
    }
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error('The URL format is invalid. Try something like https://example.com.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS web URLs can be analyzed.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('URLs containing embedded credentials are not allowed.');
  }

  const cleanHost = parsed.hostname.replace(/^\[|\]$/g, '');

  if (isBlockedHostname(cleanHost)) {
    throw new Error('Private, local, and internal network addresses cannot be analyzed.');
  }

  if (!cleanHost.includes('.') && !net.isIP(cleanHost)) {
    throw new Error('Please enter a complete domain name (for example, example.com).');
  }

  if (!net.isIP(cleanHost)) {
    let records: { address: string; family: number }[];
    try {
      records = await dns.lookup(cleanHost, { all: true });
    } catch {
      throw new Error(`Could not resolve domain "${cleanHost}". Check the spelling and try again.`);
    }
    if (!records.length || records.some((r) => isPrivateOrReservedIp(r.address))) {
      throw new Error('This domain resolves to a restricted network address and cannot be analyzed.');
    }
  }

  return parsed;
}

async function safeFetchWithRedirects(
  initialUrl: URL,
  timeoutMs: number,
  method: 'GET' | 'HEAD' = 'GET'
): Promise<{ response: Response; finalUrl: URL; redirectCount: number }> {
  let currentUrl = initialUrl;
  let redirectCount = 0;

  while (redirectCount <= MAX_REDIRECTS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(currentUrl.toString(), {
        method,
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          return { response, finalUrl: currentUrl, redirectCount };
        }
        if (redirectCount === MAX_REDIRECTS) {
          throw new Error('Too many redirects while fetching this URL.');
        }
        const resolvedNext = new URL(location, currentUrl).toString();
        currentUrl = await assertSafePublicUrl(resolvedNext);
        redirectCount++;
        continue;
      }

      return { response, finalUrl: currentUrl, redirectCount };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('The target website took too long to respond (timed out after 12s).');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Too many redirects while fetching this URL.');
}

async function readTextWithLimit(response: Response, maxBytes: number): Promise<{ text: string; byteLength: number }> {
  const reader = response.body?.getReader();
  if (!reader) {
    const text = await response.text();
    const bytes = Buffer.byteLength(text, 'utf8');
    return { text: bytes > maxBytes ? text.slice(0, maxBytes) : text, byteLength: bytes };
  }

  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;

    if (total + value.byteLength > maxBytes) {
      const remaining = maxBytes - total;
      if (remaining > 0) {
        chunks.push(value.subarray(0, remaining));
        total += remaining;
      }
      await reader.cancel();
      break;
    }
    chunks.push(value);
    total += value.byteLength;
  }

  const merged = Buffer.concat(chunks.map((c) => Buffer.from(c)));
  return { text: merged.toString('utf8'), byteLength: total };
}

async function checkAuxResource(origin: string, pathname: string): Promise<boolean | null> {
  try {
    const target = await assertSafePublicUrl(`${origin}${pathname}`);
    const { response } = await safeFetchWithRedirects(target, AUX_TIMEOUT_MS, 'HEAD');
    if (response.status >= 200 && response.status < 300) return true;
    if (response.status === 405) {
      const { response: getRes } = await safeFetchWithRedirects(target, AUX_TIMEOUT_MS, 'GET');
      return getRes.status >= 200 && getRes.status < 300;
    }
    return false;
  } catch {
    return null;
  }
}

function extractSchemaTypesAndSummaries(
  rawSchemas: Record<string, unknown>[]
): { types: string[]; summaries: SchemaSummary[] } {
  const typesSet = new Set<string>();
  const summaries: SchemaSummary[] = [];

  const inspectNode = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(inspectNode);
      return;
    }
    const obj = node as Record<string, unknown>;
    if (Array.isArray(obj['@graph'])) {
      obj['@graph'].forEach(inspectNode);
    }
    const rawType = obj['@type'];
    const nodeTypes: string[] = [];
    if (typeof rawType === 'string' && rawType.trim()) {
      nodeTypes.push(rawType.trim());
    } else if (Array.isArray(rawType)) {
      rawType.forEach((t) => {
        if (typeof t === 'string' && t.trim()) nodeTypes.push(t.trim());
      });
    }

    const nameVal =
      (typeof obj.name === 'string' && obj.name.trim()) ||
      (typeof obj.headline === 'string' && obj.headline.trim()) ||
      (typeof obj.url === 'string' && obj.url.trim()) ||
      '';

    nodeTypes.forEach((t) => {
      typesSet.add(t);
      if (summaries.length < 20) {
        summaries.push({ type: t.slice(0, 80), name: nameVal.slice(0, 140) });
      }
    });
  };

  rawSchemas.forEach(inspectNode);

  return {
    types: Array.from(typesSet).slice(0, 30),
    summaries,
  };
}

function extractContentMetrics($: cheerio.CheerioAPI, htmlSizeBytes: number) {
  const $clone = cheerio.load($.html());
  $clone('script, style, noscript, svg, template, iframe').remove();
  const visibleText = $clone('body').text().replace(/\s+/g, ' ').trim();
  const words = visibleText
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, ''))
    .filter((w) => w.length > 0);

  const wordCount = words.length;
  const readingTimeMin = wordCount > 0 ? Math.max(1, Math.round(wordCount / 225)) : 0;
  const textBytes = Buffer.byteLength(visibleText, 'utf8');
  const textHtmlRatio = htmlSizeBytes > 0 ? Math.min(100, Math.round((textBytes / htmlSizeBytes) * 1000) / 10) : 0;

  const freq = new Map<string, number>();
  for (const w of words) {
    const lower = w.toLowerCase();
    if (lower.length < 3 || /^\d+$/.test(lower) || STOP_WORDS.has(lower)) continue;
    freq.set(lower, (freq.get(lower) || 0) + 1);
  }

  const topKeywords: KeywordItem[] = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([word, count]) => ({
      word: word.slice(0, 40),
      count,
      density: wordCount > 0 ? Math.round((count / wordCount) * 1000) / 10 : 0,
    }));

  return { wordCount, readingTimeMin, textHtmlRatio, topKeywords };
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  app.post('/api/analyze', async (req, res) => {
    try {
      const { url } = req.body ?? {};
      if (!url || typeof url !== 'string') {
        return res.status(400).json({ error: 'Please enter a website URL to analyze.' });
      }

      let safeUrl: URL;
      try {
        safeUrl = await assertSafePublicUrl(url);
      } catch (validationErr) {
        return res.status(400).json({
          error: validationErr instanceof Error ? validationErr.message : 'Invalid URL provided.',
        });
      }

      const startedAt = Date.now();
      let fetchResult: { response: Response; finalUrl: URL; redirectCount: number };
      try {
        fetchResult = await safeFetchWithRedirects(safeUrl, FETCH_TIMEOUT_MS, 'GET');
      } catch (fetchErr) {
        const msg = fetchErr instanceof Error ? fetchErr.message : 'Could not reach the website.';
        const status = msg.includes('timed out') ? 504 : 502;
        return res.status(status).json({ error: msg });
      }

      const responseTimeMs = Date.now() - startedAt;
      const { response, finalUrl, redirectCount } = fetchResult;

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (
        contentType &&
        !contentType.includes('text/html') &&
        !contentType.includes('application/xhtml') &&
        !contentType.includes('text/plain') &&
        !contentType.includes('application/xml')
      ) {
        return res.status(400).json({
          error: `URL returned non-HTML content (${contentType.split(';')[0]}). Enter a webpage URL instead.`,
        });
      }

      const { text: html, byteLength: htmlSizeBytes } = await readTextWithLimit(response, MAX_HTML_BYTES);
      const $ = cheerio.load(html);

      const metaByName = new Map<string, string>();
      const social = { og: {} as Record<string, string>, twitter: {} as Record<string, string> };
      $('meta').each((_, el) => {
        const name = ($(el).attr('name') || '').trim().toLowerCase();
        const property = ($(el).attr('property') || '').trim().toLowerCase();
        const contentVal = ($(el).attr('content') || '').replace(/\s+/g, ' ').trim();
        if (!contentVal) return;

        if (name && !metaByName.has(name)) {
          metaByName.set(name, contentVal);
        }
        if (property.startsWith('og:') && Object.keys(social.og).length < 20) {
          const ogKey = property.slice(3).slice(0, 60);
          if (ogKey && !(ogKey in social.og)) social.og[ogKey] = contentVal.slice(0, 500);
        }
        const twRaw = name.startsWith('twitter:') ? name : property.startsWith('twitter:') ? property : '';
        if (twRaw && Object.keys(social.twitter).length < 20) {
          const twKey = twRaw.slice(8).slice(0, 60);
          if (twKey && !(twKey in social.twitter)) social.twitter[twKey] = contentVal.slice(0, 500);
        }
      });

      const title = $('title').first().text().replace(/\s+/g, ' ').trim() || 'Missing';
      const description = metaByName.get('description') || 'Missing';

      const rawCanonical = $('link[rel="canonical"]').attr('href')?.trim() || '';
      let canonical = 'Missing';
      if (rawCanonical) {
        try {
          canonical = new URL(rawCanonical, finalUrl).toString();
        } catch {
          canonical = rawCanonical;
        }
      }

      const robotsTag = metaByName.get('robots') || metaByName.get('googlebot') || 'Missing';
      const xRobotsTag = response.headers.get('x-robots-tag')?.trim() || 'Missing';
      const isIndexable =
        response.status >= 200 &&
        response.status < 300 &&
        !robotsTag.toLowerCase().includes('noindex') &&
        !xRobotsTag.toLowerCase().includes('noindex');

      // Headings
      const headings: HeadingItem[] = [];
      const headingCounts: Record<HeadingLevel, number> = {
        h1: 0,
        h2: 0,
        h3: 0,
        h4: 0,
        h5: 0,
        h6: 0,
      };
      $('h1, h2, h3, h4, h5, h6').each((_, el) => {
        const level = el.tagName.toLowerCase() as HeadingLevel;
        if (level in headingCounts) {
          headingCounts[level]++;
          if (headings.length < 150) {
            headings.push({
              level,
              text: $(el).text().replace(/\s+/g, ' ').trim().slice(0, 220),
            });
          }
        }
      });

      // Links
      let internalLinks = 0;
      let externalLinks = 0;
      let nofollowLinks = 0;
      let emptyAnchorLinks = 0;
      const linkItems: LinkItem[] = [];
      const baseHost = finalUrl.hostname.replace(/^www\./, '').toLowerCase();

      $('a[href]').each((_, el) => {
        try {
          const rawHref = $(el).attr('href')?.trim();
          if (
            !rawHref ||
            rawHref.startsWith('#') ||
            rawHref.startsWith('javascript:') ||
            rawHref.startsWith('mailto:') ||
            rawHref.startsWith('tel:')
          ) {
            return;
          }
          const resolved = new URL(rawHref, finalUrl);
          if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return;

          const linkHost = resolved.hostname.replace(/^www\./, '').toLowerCase();
          const type: 'internal' | 'external' = linkHost === baseHost ? 'internal' : 'external';
          if (type === 'internal') internalLinks++;
          else externalLinks++;

          const rel = ($(el).attr('rel') || '').toLowerCase();
          const nofollow = rel.includes('nofollow') || rel.includes('ugc') || rel.includes('sponsored');
          if (nofollow) nofollowLinks++;

          const text = $(el).text().replace(/\s+/g, ' ').trim();
          const ariaLabel = $(el).attr('aria-label')?.trim() || '';
          const imgAlt = $(el).find('img[alt]').first().attr('alt')?.trim() || '';
          const accessibleLabel = text || ariaLabel || imgAlt;
          if (!accessibleLabel) emptyAnchorLinks++;

          if (linkItems.length < 120) {
            linkItems.push({
              href: resolved.toString().slice(0, 500),
              text: (accessibleLabel || '(No anchor text)').slice(0, 140),
              type,
              nofollow,
              target: ($(el).attr('target') || '').slice(0, 20),
            });
          }
        } catch {
          // ignore malformed href
        }
      });

      const links = {
        total: internalLinks + externalLinks,
        internal: internalLinks,
        external: externalLinks,
        nofollow: nofollowLinks,
        emptyAnchor: emptyAnchorLinks,
        items: linkItems,
      };

      // Images
      let totalImages = 0;
      let missingAlt = 0;
      let emptyAlt = 0;
      let missingDimensions = 0;
      let lazyLoaded = 0;
      const imageItems: ImageItem[] = [];

      $('img').each((_, el) => {
        totalImages++;
        const altAttr = $(el).attr('alt');
        const hasAltAttr = altAttr !== undefined;
        const altTrimmed = (altAttr || '').replace(/\s+/g, ' ').trim();
        if (!hasAltAttr) {
          missingAlt++;
        } else if (altTrimmed === '') {
          emptyAlt++;
        }

        const hasWidth = Boolean($(el).attr('width'));
        const hasHeight = Boolean($(el).attr('height'));
        const hasDimensions = hasWidth && hasHeight;
        if (!hasDimensions) missingDimensions++;

        const loading = ($(el).attr('loading') || '').toLowerCase().trim();
        if (loading === 'lazy') lazyLoaded++;

        const rawSrc = $(el).attr('src') || $(el).attr('data-src') || '';
        let resolvedSrc = rawSrc;
        if (rawSrc && !rawSrc.startsWith('data:')) {
          try {
            resolvedSrc = new URL(rawSrc, finalUrl).toString();
          } catch {
            resolvedSrc = rawSrc;
          }
        }

        if (imageItems.length < 80) {
          imageItems.push({
            src: (resolvedSrc.startsWith('data:') ? 'data:image (inline)' : resolvedSrc).slice(0, 400),
            alt: altTrimmed.slice(0, 180),
            hasAlt: hasAltAttr && altTrimmed.length > 0,
            hasDimensions,
            loading: loading || 'eager',
          });
        }
      });

      const images = {
        total: totalImages,
        missingAlt: missingAlt + emptyAlt,
        emptyAlt,
        missingDimensions,
        lazyLoaded,
        items: imageItems,
      };

      // Schema (JSON-LD)
      const schema: Record<string, unknown>[] = [];
      let schemaErrors = 0;
      $('script[type="application/ld+json"]').each((_, el) => {
        const raw = $(el).html()?.trim();
        if (!raw) return;
        try {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            if (Array.isArray(parsed)) {
              parsed.forEach((entry) => {
                if (entry && typeof entry === 'object') schema.push(entry as Record<string, unknown>);
              });
            } else {
              schema.push(parsed as Record<string, unknown>);
            }
          }
        } catch {
          schemaErrors++;
        }
      });

      const { types: schemaTypes, summaries: schemaSummaries } = extractSchemaTypesAndSummaries(schema);

      // Resolve relative og:image / twitter:image for accurate social card preview
      if (social.og.image) {
        try {
          social.og.image = new URL(social.og.image, finalUrl).toString().slice(0, 500);
        } catch {
          // keep original
        }
      }
      if (social.twitter.image) {
        try {
          social.twitter.image = new URL(social.twitter.image, finalUrl).toString().slice(0, 500);
        } catch {
          // keep original
        }
      }

      // Favicon resolution
      const rawFavicon =
        $('link[rel="icon"]').attr('href') ||
        $('link[rel="shortcut icon"]').attr('href') ||
        $('link[rel="apple-touch-icon"]').attr('href') ||
        '';
      let favicon = 'Missing';
      if (rawFavicon) {
        try {
          favicon = new URL(rawFavicon, finalUrl).toString().slice(0, 400);
        } catch {
          favicon = rawFavicon.slice(0, 400);
        }
      }

      const content = extractContentMetrics($, htmlSizeBytes);

      // Auxiliary robots.txt and sitemap.xml checks in parallel
      const [hasRobotsTxt, hasSitemapXml] = await Promise.all([
        checkAuxResource(finalUrl.origin, '/robots.txt'),
        checkAuxResource(finalUrl.origin, '/sitemap.xml'),
      ]);

      const advanced = {
        lang: $('html').attr('lang')?.trim() || 'Missing',
        charset:
          $('meta[charset]').attr('charset')?.trim() ||
          $('meta[http-equiv="Content-Type"]').attr('content')?.trim() ||
          'Missing',
        viewport: metaByName.get('viewport') || 'Missing',
        favicon,
        themeColor: metaByName.get('theme-color') || 'Missing',
        hreflangCount: $('link[rel="alternate"][hreflang]').length,
        hasRobotsTxt,
        hasSitemapXml,
      };

      // SPA Detection: minimal visible body text + root container + module bundle
      const isSPA =
        content.wordCount < 40 &&
        $('body').children().length <= 6 &&
        ($('#root').length > 0 ||
          $('#app').length > 0 ||
          $('#__next').length > 0 ||
          $('script[type="module"]').length > 0);

      res.json({
        url: safeUrl.toString(),
        finalUrl: finalUrl.toString(),
        httpStatus: response.status,
        responseTimeMs,
        htmlSizeBytes,
        redirectCount,
        isHttps: finalUrl.protocol === 'https:',
        title,
        description,
        canonical,
        robotsTag,
        xRobotsTag,
        isIndexable,
        headings,
        headingCounts,
        links,
        images,
        content,
        schema: schema.slice(0, 12),
        schemaTypes,
        schemaSummaries,
        schemaCount: schema.length,
        schemaErrors,
        social,
        advanced,
        isSPA,
        analyzedAt: Date.now(),
      });
    } catch (error) {
      console.error('Analyze endpoint error:', error);
      res.status(500).json({
        error: 'Unable to analyze this URL right now. The site may block automated requests or be unreachable.',
      });
    }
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
