import type { ActionItem, CategoryScore, HeadingItem, HeadingLevel, ScoreBreakdown, SeoData } from '../types/seo';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function getHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function normalizeSeoData(raw: Partial<SeoData> & { url: string }): SeoData {
  const headings: HeadingItem[] = Array.isArray(raw.headings)
    ? raw.headings
        .filter((h): h is HeadingItem => Boolean(h && typeof h.level === 'string'))
        .map((h) => ({
          level: (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(h.level.toLowerCase())
            ? h.level.toLowerCase()
            : 'h2') as HeadingLevel,
          text: typeof h.text === 'string' ? h.text : '',
        }))
    : [];

  const headingCounts: Record<HeadingLevel, number> = raw.headingCounts ?? {
    h1: headings.filter((h) => h.level === 'h1').length,
    h2: headings.filter((h) => h.level === 'h2').length,
    h3: headings.filter((h) => h.level === 'h3').length,
    h4: headings.filter((h) => h.level === 'h4').length,
    h5: headings.filter((h) => h.level === 'h5').length,
    h6: headings.filter((h) => h.level === 'h6').length,
  };

  const robotsTag = raw.robotsTag || 'Missing';
  const xRobotsTag = raw.xRobotsTag || 'Missing';
  const finalUrl = raw.finalUrl || raw.url;
  const httpStatus = typeof raw.httpStatus === 'number' ? raw.httpStatus : 200;
  const isIndexable =
    typeof raw.isIndexable === 'boolean'
      ? raw.isIndexable
      : httpStatus >= 200 &&
        httpStatus < 300 &&
        !robotsTag.toLowerCase().includes('noindex') &&
        !xRobotsTag.toLowerCase().includes('noindex');

  const schemaArr = Array.isArray(raw.schema) ? raw.schema : [];
  const schemaTypes = Array.isArray(raw.schemaTypes) ? raw.schemaTypes : [];
  const schemaSummaries = Array.isArray(raw.schemaSummaries)
    ? raw.schemaSummaries
    : schemaArr
        .filter((s): s is { type: string; name?: string } => Boolean(s && typeof (s as Record<string, unknown>).type === 'string'))
        .map((s) => ({ type: s.type, name: typeof s.name === 'string' ? s.name : '' }));

  return {
    url: raw.url,
    finalUrl,
    httpStatus,
    responseTimeMs: typeof raw.responseTimeMs === 'number' ? raw.responseTimeMs : 0,
    htmlSizeBytes: typeof raw.htmlSizeBytes === 'number' ? raw.htmlSizeBytes : 0,
    redirectCount: typeof raw.redirectCount === 'number' ? raw.redirectCount : 0,
    isHttps: typeof raw.isHttps === 'boolean' ? raw.isHttps : finalUrl.startsWith('https://'),
    title: raw.title || 'Missing',
    description: raw.description || 'Missing',
    canonical: raw.canonical || 'Missing',
    robotsTag,
    xRobotsTag,
    isIndexable,
    headings,
    headingCounts,
    links: {
      total: raw.links?.total ?? 0,
      internal: raw.links?.internal ?? 0,
      external: raw.links?.external ?? 0,
      nofollow: raw.links?.nofollow ?? 0,
      emptyAnchor: raw.links?.emptyAnchor ?? 0,
      items: Array.isArray(raw.links?.items) ? raw.links.items : [],
    },
    images: {
      total: raw.images?.total ?? 0,
      missingAlt: raw.images?.missingAlt ?? 0,
      emptyAlt: raw.images?.emptyAlt ?? 0,
      missingDimensions: raw.images?.missingDimensions ?? 0,
      lazyLoaded: raw.images?.lazyLoaded ?? 0,
      items: Array.isArray(raw.images?.items) ? raw.images.items : [],
    },
    content: {
      wordCount: raw.content?.wordCount ?? 0,
      readingTimeMin: raw.content?.readingTimeMin ?? 0,
      textHtmlRatio: raw.content?.textHtmlRatio ?? 0,
      topKeywords: Array.isArray(raw.content?.topKeywords) ? raw.content.topKeywords : [],
    },
    schema: schemaArr,
    schemaTypes,
    schemaSummaries,
    schemaCount: typeof raw.schemaCount === 'number' ? raw.schemaCount : Math.max(schemaArr.length, schemaTypes.length),
    schemaErrors: typeof raw.schemaErrors === 'number' ? raw.schemaErrors : 0,
    social: {
      og: raw.social?.og && typeof raw.social.og === 'object' ? raw.social.og : {},
      twitter: raw.social?.twitter && typeof raw.social.twitter === 'object' ? raw.social.twitter : {},
    },
    advanced: {
      lang: raw.advanced?.lang || 'Missing',
      charset: raw.advanced?.charset || 'Missing',
      viewport: raw.advanced?.viewport || 'Missing',
      favicon: raw.advanced?.favicon || 'Missing',
      themeColor: raw.advanced?.themeColor || 'Missing',
      hreflangCount: raw.advanced?.hreflangCount ?? 0,
      hasRobotsTxt: raw.advanced?.hasRobotsTxt ?? null,
      hasSitemapXml: raw.advanced?.hasSitemapXml ?? null,
    },
    isSPA: Boolean(raw.isSPA),
    analyzedAt: typeof raw.analyzedAt === 'number' ? raw.analyzedAt : Date.now(),
  };
}

export function detectHeadingSkips(headings: HeadingItem[]): string[] {
  const issues: string[] = [];
  let prevLevel = 0;
  for (const h of headings) {
    const levelNum = Number(h.level.slice(1));
    if (prevLevel > 0 && levelNum > prevLevel + 1) {
      issues.push(`Skipped from H${prevLevel} to H${levelNum} ("${h.text.slice(0, 45) || 'Untitled'}")`);
      if (issues.length >= 5) break;
    }
    prevLevel = levelNum;
  }
  return issues;
}

export function analyzeSeoScore(data: SeoData): ScoreBreakdown {
  const actions: ActionItem[] = [];
  const host = getHostname(data.finalUrl);

  // 1. On-Page Essentials (35 pts: Title 18, Description 17)
  let onPageScore = 0;
  const titleLen = data.title !== 'Missing' ? data.title.length : 0;
  if (data.title === 'Missing') {
    actions.push({
      id: 'title-missing',
      category: 'On-Page',
      severity: 'critical',
      title: 'Add a unique HTML title tag',
      summary: 'No <title> tag was found. Search engines rely on it as the primary clickable headline.',
      howToFix: 'Insert a concise, keyword-relevant title between 30 and 60 characters inside your <head>.',
      impactPoints: 18,
      codeSnippet: `<title>${escapeHtml(host)} — Primary Value Proposition</title>`,
    });
  } else if (titleLen < 30 || titleLen > 60) {
    onPageScore += 10;
    actions.push({
      id: 'title-length',
      category: 'On-Page',
      severity: 'warning',
      title: titleLen < 30 ? 'Expand short title tag' : 'Shorten long title tag',
      summary: `Your title is ${titleLen} characters. Google typically displays 30–60 characters before truncating.`,
      howToFix:
        titleLen < 30
          ? 'Add descriptive context or your primary keyword + brand name so the title lands between 30 and 60 characters.'
          : 'Trim secondary words so the core message appears cleanly within 60 characters.',
      impactPoints: 8,
      codeSnippet: `<title>${escapeHtml(data.title.slice(0, 57))}${titleLen > 60 ? '...' : ''}</title>`,
    });
  } else {
    onPageScore += 18;
    actions.push({
      id: 'title-ok',
      category: 'On-Page',
      severity: 'passed',
      title: 'Title tag length is optimal',
      summary: `Present and ${titleLen} characters (within the 30–60 character sweet spot).`,
      howToFix: 'No action needed.',
      impactPoints: 0,
    });
  }

  const descLen = data.description !== 'Missing' ? data.description.length : 0;
  if (data.description === 'Missing') {
    actions.push({
      id: 'desc-missing',
      category: 'On-Page',
      severity: 'critical',
      title: 'Add a meta description',
      summary: 'This page lacks a meta description, forcing search engines to pull arbitrary snippets from body text.',
      howToFix: 'Write a compelling 120–160 character summary with a clear call to action.',
      impactPoints: 17,
      codeSnippet: `<meta name="description" content="Describe what visitors get on ${escapeHtml(host)} in 120 to 160 characters." />`,
    });
  } else if (descLen < 120 || descLen > 160) {
    onPageScore += 10;
    actions.push({
      id: 'desc-length',
      category: 'On-Page',
      severity: 'warning',
      title: descLen < 120 ? 'Expand meta description' : 'Trim meta description to prevent truncation',
      summary: `Your meta description is ${descLen} characters (recommended: 120–160 characters).`,
      howToFix:
        descLen < 120
          ? 'Add specific benefits or differentiators to make your search result snippet stand out.'
          : 'Tighten the wording to under 160 characters so key information is not cut off.',
      impactPoints: 7,
    });
  } else {
    onPageScore += 17;
    actions.push({
      id: 'desc-ok',
      category: 'On-Page',
      severity: 'passed',
      title: 'Meta description is well-sized',
      summary: `Present and ${descLen} characters (within the ideal 120–160 range).`,
      howToFix: 'No action needed.',
      impactPoints: 0,
    });
  }

  // 2. Content & Heading Structure (20 pts: H1 12, Hierarchy/Depth 8)
  let structureScore = 0;
  const h1Count = data.headingCounts.h1;
  if (h1Count === 0) {
    actions.push({
      id: 'h1-missing',
      category: 'Structure',
      severity: 'critical',
      title: 'Add a primary H1 heading',
      summary: 'No H1 tag was detected. Search crawlers use H1 to confirm the main topic of the page.',
      howToFix: 'Wrap your main visible page headline in a single <h1> element.',
      impactPoints: 12,
      codeSnippet: `<h1>${escapeHtml(data.title !== 'Missing' ? data.title : 'Main Page Headline')}</h1>`,
    });
  } else if (h1Count > 1) {
    structureScore += 7;
    actions.push({
      id: 'h1-multiple',
      category: 'Structure',
      severity: 'warning',
      title: `Consolidate ${h1Count} H1 tags into one primary H1`,
      summary: 'Multiple H1 tags dilute topical hierarchy for screen readers and search bots.',
      howToFix: 'Keep the main hero headline as <h1> and demote secondary section headings to <h2>.',
      impactPoints: 5,
    });
  } else {
    structureScore += 12;
    actions.push({
      id: 'h1-ok',
      category: 'Structure',
      severity: 'passed',
      title: 'Single H1 heading detected',
      summary: 'Your page defines one clear primary heading.',
      howToFix: 'No action needed.',
      impactPoints: 0,
    });
  }

  const skips = detectHeadingSkips(data.headings);
  if (data.headings.length === 0) {
    // already flagged via missing H1
  } else if (skips.length > 0) {
    structureScore += 4;
    actions.push({
      id: 'heading-skips',
      category: 'Structure',
      severity: 'warning',
      title: 'Fix skipped heading levels',
      summary: `${skips[0]}${skips.length > 1 ? ` (+${skips.length - 1} more)` : ''}.`,
      howToFix: 'Nest headings sequentially (H1 → H2 → H3) instead of jumping levels for visual styling.',
      impactPoints: 4,
    });
  } else if (data.headingCounts.h2 > 0 || data.content.wordCount >= 150) {
    structureScore += 8;
    actions.push({
      id: 'heading-hierarchy-ok',
      category: 'Structure',
      severity: 'passed',
      title: 'Clean heading hierarchy',
      summary: `${data.headings.length} headings flow sequentially without skipped levels.`,
      howToFix: 'No action needed.',
      impactPoints: 0,
    });
  } else {
    structureScore += 5;
    actions.push({
      id: 'add-subheadings',
      category: 'Structure',
      severity: 'warning',
      title: 'Add H2 subheadings to structure content',
      summary: 'No H2 subheadings were found to break up page sections.',
      howToFix: 'Introduce descriptive <h2> tags for each key section to improve scannability and featured snippet eligibility.',
      impactPoints: 3,
    });
  }

  // 3. Technical SEO (25 pts: Indexability 10, Canonical 6, HTTPS 4, Viewport & Lang 5)
  let technicalScore = 0;
  if (!data.isIndexable) {
    actions.push({
      id: 'noindex',
      category: 'Technical',
      severity: 'critical',
      title: 'Page is blocked from search indexing',
      summary: `Detected non-indexable status (HTTP ${data.httpStatus}, robots: ${data.robotsTag}, X-Robots-Tag: ${data.xRobotsTag}).`,
      howToFix: 'Remove "noindex" from your meta robots tag or HTTP response headers if this page should rank.',
      impactPoints: 10,
      codeSnippet: `<meta name="robots" content="index, follow" />`,
    });
  } else {
    technicalScore += 10;
    actions.push({
      id: 'indexable-ok',
      category: 'Technical',
      severity: 'passed',
      title: 'Page is crawlable and indexable',
      summary: `Returned HTTP ${data.httpStatus} with no noindex directives.`,
      howToFix: 'No action needed.',
      impactPoints: 0,
    });
  }

  if (data.canonical === 'Missing') {
    actions.push({
      id: 'canonical-missing',
      category: 'Technical',
      severity: 'warning',
      title: 'Add a canonical link tag',
      summary: 'Without a canonical URL, query parameters or trailing slashes can split ranking signals.',
      howToFix: 'Add a self-referencing <link rel="canonical"> inside <head>.',
      impactPoints: 6,
      codeSnippet: `<link rel="canonical" href="${escapeHtml(data.finalUrl)}" />`,
    });
  } else {
    technicalScore += 6;
    actions.push({
      id: 'canonical-ok',
      category: 'Technical',
      severity: 'passed',
      title: 'Canonical URL is configured',
      summary: `Canonical points to ${data.canonical}.`,
      howToFix: 'No action needed.',
      impactPoints: 0,
    });
  }

  if (data.isHttps) {
    technicalScore += 4;
  } else {
    actions.push({
      id: 'https-missing',
      category: 'Technical',
      severity: 'critical',
      title: 'Serve the site over HTTPS',
      summary: 'The final URL loaded over unencrypted HTTP, which hurts trust and search rankings.',
      howToFix: 'Install an SSL/TLS certificate and 301-redirect all HTTP traffic to HTTPS.',
      impactPoints: 4,
    });
  }

  const hasViewport = data.advanced.viewport !== 'Missing';
  const hasLang = data.advanced.lang !== 'Missing';
  if (hasViewport && hasLang) {
    technicalScore += 5;
  } else {
    if (hasViewport) technicalScore += 3;
    if (hasLang) technicalScore += 2;
    if (!hasViewport) {
      actions.push({
        id: 'viewport-missing',
        category: 'Technical',
        severity: 'warning',
        title: 'Add a mobile viewport meta tag',
        summary: 'Missing viewport configuration hurts mobile-first indexing and Core Web Vitals.',
        howToFix: 'Include the standard responsive viewport meta tag in your <head>.',
        impactPoints: 3,
        codeSnippet: `<meta name="viewport" content="width=device-width, initial-scale=1.0" />`,
      });
    }
    if (!hasLang) {
      actions.push({
        id: 'lang-missing',
        category: 'Technical',
        severity: 'warning',
        title: 'Declare the HTML language attribute',
        summary: 'The <html> tag is missing a lang attribute, impacting accessibility and regional SEO.',
        howToFix: 'Add lang="en" (or your page language code) to the opening <html> tag.',
        impactPoints: 2,
        codeSnippet: `<html lang="en">`,
      });
    }
  }

  // 4. Media & Links (10 pts: Image Alt 7, Link Anchor Accessibility 3)
  let mediaScore = 0;
  if (data.images.total === 0) {
    mediaScore += 7;
  } else {
    const ratio = (data.images.total - data.images.missingAlt) / data.images.total;
    mediaScore += Math.round(ratio * 7);
    if (data.images.missingAlt > 0) {
      actions.push({
        id: 'img-alt-missing',
        category: 'Media',
        severity: data.images.missingAlt >= 3 ? 'critical' : 'warning',
        title: `Add alt text to ${data.images.missingAlt} image${data.images.missingAlt === 1 ? '' : 's'}`,
        summary: `${data.images.missingAlt} of ${data.images.total} images lack descriptive alt text, hurting image search and accessibility.`,
        howToFix: 'Add concise, descriptive alt attributes to meaningful images (use alt="" only for purely decorative graphics).',
        impactPoints: 7 - Math.round(ratio * 7),
        codeSnippet: `<img src="/example.jpg" alt="Descriptive summary of the image" width="800" height="600" loading="lazy" />`,
      });
    } else {
      actions.push({
        id: 'img-alt-ok',
        category: 'Media',
        severity: 'passed',
        title: 'All images include alt text',
        summary: `All ${data.images.total} detected images have alt attributes.`,
        howToFix: 'No action needed.',
        impactPoints: 0,
      });
    }
  }

  if (data.links.emptyAnchor === 0) {
    mediaScore += 3;
  } else {
    mediaScore += 1;
    actions.push({
      id: 'empty-anchor',
      category: 'Media',
      severity: 'warning',
      title: `Fix ${data.links.emptyAnchor} link${data.links.emptyAnchor === 1 ? '' : 's'} with empty anchor text`,
      summary: 'Links without visible text or aria-label give crawlers zero context about the destination page.',
      howToFix: 'Add descriptive anchor text or an aria-label to icon-only links.',
      impactPoints: 2,
    });
  }

  // 5. Social & Structured Data (10 pts: OpenGraph/Twitter 5, JSON-LD Schema 5)
  let socialSchemaScore = 0;
  const ogCount = Object.keys(data.social.og).length;
  const twitterCount = Object.keys(data.social.twitter).length;
  const hasCoreOg = Boolean(data.social.og.title && data.social.og.description && data.social.og.image);

  if (hasCoreOg) {
    socialSchemaScore += 5;
    actions.push({
      id: 'og-ok',
      category: 'Social & Schema',
      severity: 'passed',
      title: 'OpenGraph social metadata complete',
      summary: `${ogCount} OpenGraph and ${twitterCount} Twitter Card tags detected.`,
      howToFix: 'No action needed.',
      impactPoints: 0,
    });
  } else if (ogCount > 0) {
    socialSchemaScore += 3;
    actions.push({
      id: 'og-partial',
      category: 'Social & Schema',
      severity: 'warning',
      title: 'Complete missing OpenGraph tags',
      summary: 'Your page has partial social metadata. Adding og:title, og:description, and og:image improves link share CTR.',
      howToFix: 'Ensure og:title, og:description, og:image, and twitter:card are all defined.',
      impactPoints: 2,
      codeSnippet: `<meta property="og:title" content="${escapeHtml(data.title !== 'Missing' ? data.title : host)}" />\n<meta property="og:description" content="${escapeHtml(data.description !== 'Missing' ? data.description : 'Page summary')}" />\n<meta property="og:image" content="${escapeHtml(data.finalUrl.replace(/\/$/, ''))}/og-image.jpg" />\n<meta name="twitter:card" content="summary_large_image" />`,
    });
  } else {
    actions.push({
      id: 'og-missing',
      category: 'Social & Schema',
      severity: 'warning',
      title: 'Add OpenGraph and Twitter Card metadata',
      summary: 'No OpenGraph tags were found. Links shared on LinkedIn, Slack, or X will lack rich preview cards.',
      howToFix: 'Add og:title, og:description, og:image, and twitter:card tags inside <head>.',
      impactPoints: 5,
      codeSnippet: `<meta property="og:title" content="${escapeHtml(data.title !== 'Missing' ? data.title : host)}" />\n<meta property="og:description" content="${escapeHtml(data.description !== 'Missing' ? data.description : 'Page summary')}" />\n<meta property="og:image" content="${escapeHtml(data.finalUrl.replace(/\/$/, ''))}/og-image.jpg" />\n<meta name="twitter:card" content="summary_large_image" />`,
    });
  }

  if (data.schemaErrors > 0) {
    socialSchemaScore += 2;
    actions.push({
      id: 'schema-invalid',
      category: 'Social & Schema',
      severity: 'critical',
      title: `Fix ${data.schemaErrors} malformed JSON-LD block${data.schemaErrors === 1 ? '' : 's'}`,
      summary: 'Invalid JSON syntax prevents Google from parsing your structured data for rich results.',
      howToFix: 'Validate your <script type="application/ld+json"> blocks and remove trailing commas or unescaped quotes.',
      impactPoints: 3,
    });
  } else if (data.schemaCount > 0) {
    socialSchemaScore += 5;
    actions.push({
      id: 'schema-ok',
      category: 'Social & Schema',
      severity: 'passed',
      title: 'Valid JSON-LD structured data detected',
      summary: data.schemaTypes.length
        ? `Detected schema types: ${data.schemaTypes.slice(0, 4).join(', ')}.`
        : `${data.schemaCount} structured data block(s) parsed cleanly.`,
      howToFix: 'No action needed.',
      impactPoints: 0,
    });
  } else {
    actions.push({
      id: 'schema-missing',
      category: 'Social & Schema',
      severity: 'warning',
      title: 'Add JSON-LD structured data',
      summary: 'No Schema.org JSON-LD markup was found. Structured data unlocks rich snippets in search results.',
      howToFix: 'Add an Organization, WebSite, LocalBusiness, or Article JSON-LD script block to <head>.',
      impactPoints: 5,
      codeSnippet: `<script type="application/ld+json">\n${JSON.stringify(
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: data.title !== 'Missing' ? data.title : host,
          url: data.finalUrl,
        },
        null,
        2
      )}\n</script>`,
    });
  }

  const categories: CategoryScore[] = [
    { id: 'On-Page', score: onPageScore, maxScore: 35, percentage: Math.round((onPageScore / 35) * 100) },
    { id: 'Structure', score: structureScore, maxScore: 20, percentage: Math.round((structureScore / 20) * 100) },
    { id: 'Technical', score: technicalScore, maxScore: 25, percentage: Math.round((technicalScore / 25) * 100) },
    { id: 'Media', score: mediaScore, maxScore: 10, percentage: Math.round((mediaScore / 10) * 100) },
    { id: 'Social & Schema', score: socialSchemaScore, maxScore: 10, percentage: Math.round((socialSchemaScore / 10) * 100) },
  ];

  const total = Math.min(100, Math.max(0, categories.reduce((acc, c) => acc + c.score, 0)));

  let grade: ScoreBreakdown['grade'] = 'F';
  let label = 'Needs Urgent Attention';
  if (total >= 90) {
    grade = 'A';
    label = 'Strong Search Foundation';
  } else if (total >= 80) {
    grade = 'B';
    label = 'Well Optimized';
  } else if (total >= 65) {
    grade = 'C';
    label = 'Room to Improve';
  } else if (total >= 45) {
    grade = 'D';
    label = 'High-Impact Gaps Found';
  }

  const severityRank: Record<ActionItem['severity'], number> = {
    critical: 0,
    warning: 1,
    passed: 2,
  };

  const sortedActions = [...actions].sort((a, b) => {
    if (severityRank[a.severity] !== severityRank[b.severity]) {
      return severityRank[a.severity] - severityRank[b.severity];
    }
    return b.impactPoints - a.impactPoints;
  });

  return {
    total,
    grade,
    label,
    categories,
    actions: sortedActions,
    criticalCount: sortedActions.filter((a) => a.severity === 'critical').length,
    warningCount: sortedActions.filter((a) => a.severity === 'warning').length,
    passedCount: sortedActions.filter((a) => a.severity === 'passed').length,
  };
}
