import type { ScoreBreakdown, SeoData } from '../types/seo';
import { formatBytes } from './seoScore';

export function buildMarkdownReport(data: SeoData, breakdown: ScoreBreakdown): string {
  const lines: string[] = [
    `# SEO Audit Report — ${data.finalUrl}`,
    '',
    `- **Overall Score:** ${breakdown.total}/100 (Grade ${breakdown.grade} — ${breakdown.label})`,
    `- **HTTP Status:** ${data.httpStatus} (${data.responseTimeMs}ms, ${formatBytes(data.htmlSizeBytes)})`,
    `- **Indexable:** ${data.isIndexable ? 'Yes' : 'No'}`,
    `- **Analyzed:** ${new Date(data.analyzedAt).toLocaleString()}`,
    '',
    '## Category Breakdown',
    ...breakdown.categories.map((c) => `- **${c.id}:** ${c.score}/${c.maxScore} (${c.percentage}%)`),
    '',
    '## Core Metadata',
    `- **Title (${data.title === 'Missing' ? 0 : data.title.length} chars):** ${data.title}`,
    `- **Description (${data.description === 'Missing' ? 0 : data.description.length} chars):** ${data.description}`,
    `- **Canonical:** ${data.canonical}`,
    `- **Robots Tag:** ${data.robotsTag}`,
    `- **X-Robots-Tag:** ${data.xRobotsTag}`,
    '',
    '## Action Plan',
    ...breakdown.actions.map(
      (a) =>
        `- [${a.severity.toUpperCase()}] **${a.title}**${a.impactPoints > 0 ? ` (+${a.impactPoints} pts)` : ''}: ${a.summary}${a.severity !== 'passed' ? ` Fix: ${a.howToFix}` : ''}`
    ),
    '',
    '## Page Inventory',
    `- **Word Count:** ${data.content.wordCount} words (${data.content.readingTimeMin} min read, ${data.content.textHtmlRatio}% text/HTML)`,
    `- **Headings:** H1=${data.headingCounts.h1}, H2=${data.headingCounts.h2}, H3=${data.headingCounts.h3}, H4=${data.headingCounts.h4}, H5=${data.headingCounts.h5}, H6=${data.headingCounts.h6}`,
    `- **Links:** ${data.links.total} total (${data.links.internal} internal, ${data.links.external} external, ${data.links.nofollow} nofollow)`,
    `- **Images:** ${data.images.total} total (${data.images.missingAlt} missing alt, ${data.images.missingDimensions} missing dimensions)`,
    `- **Schema Types:** ${data.schemaTypes.length > 0 ? data.schemaTypes.join(', ') : 'None detected'}`,
  ];

  return lines.join('\n');
}

export function downloadMarkdownReport(data: SeoData, breakdown: ScoreBreakdown): void {
  const markdown = buildMarkdownReport(data, breakdown);
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  let slug = 'seo-audit';
  try {
    slug = new URL(data.finalUrl).hostname.replace(/[^a-z0-9.-]/gi, '-');
  } catch {
    // fallback slug
  }
  link.href = url;
  link.download = `seo-report-${slug}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
