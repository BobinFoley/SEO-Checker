import { AlertCircle, AlertTriangle, CheckCircle2, Minus } from 'lucide-react';
import type { SeoData } from '../types/seo';
import { formatBytes } from '../lib/seoScore';

interface TechnicalTabProps {
  data: SeoData;
}

interface CheckRow {
  label: string;
  value: string;
  status: 'pass' | 'warn' | 'fail' | 'neutral';
  statusText: string;
}

export function TechnicalTab({ data }: TechnicalTabProps) {
  const rows: CheckRow[] = [
    {
      label: 'HTTPS Encryption',
      value: data.isHttps ? 'Served over HTTPS' : 'Served over unencrypted HTTP',
      status: data.isHttps ? 'pass' : 'fail',
      statusText: data.isHttps ? 'Secure' : 'Insecure',
    },
    {
      label: 'HTTP Status Code',
      value: `HTTP ${data.httpStatus}`,
      status: data.httpStatus >= 200 && data.httpStatus < 300 ? 'pass' : data.httpStatus < 400 ? 'warn' : 'fail',
      statusText: data.httpStatus >= 200 && data.httpStatus < 300 ? 'OK' : 'Check status',
    },
    {
      label: 'Redirect Hops',
      value: `${data.redirectCount} redirect${data.redirectCount === 1 ? '' : 's'}`,
      status: data.redirectCount <= 1 ? 'pass' : 'warn',
      statusText: data.redirectCount <= 1 ? 'Clean' : 'Chained',
    },
    {
      label: 'HTML Response Time',
      value: data.responseTimeMs > 0 ? `${data.responseTimeMs} ms` : 'Not recorded',
      status:
        data.responseTimeMs === 0
          ? 'neutral'
          : data.responseTimeMs <= 800
          ? 'pass'
          : data.responseTimeMs <= 1800
          ? 'warn'
          : 'fail',
      statusText:
        data.responseTimeMs === 0
          ? 'Saved'
          : data.responseTimeMs <= 800
          ? 'Fast'
          : data.responseTimeMs <= 1800
          ? 'Moderate'
          : 'Slow',
    },
    {
      label: 'HTML Document Size',
      value: data.htmlSizeBytes > 0 ? formatBytes(data.htmlSizeBytes) : 'Not recorded',
      status:
        data.htmlSizeBytes === 0
          ? 'neutral'
          : data.htmlSizeBytes <= 250 * 1024
          ? 'pass'
          : 'warn',
      statusText:
        data.htmlSizeBytes === 0 ? 'Saved' : data.htmlSizeBytes <= 250 * 1024 ? 'Lean' : 'Heavy HTML',
    },
    {
      label: 'robots.txt',
      value:
        data.advanced.hasRobotsTxt === true
          ? 'Found at domain root (/robots.txt)'
          : data.advanced.hasRobotsTxt === false
          ? 'Not found at /robots.txt'
          : 'Unavailable or blocked',
      status:
        data.advanced.hasRobotsTxt === true
          ? 'pass'
          : data.advanced.hasRobotsTxt === false
          ? 'warn'
          : 'neutral',
      statusText:
        data.advanced.hasRobotsTxt === true
          ? 'Present'
          : data.advanced.hasRobotsTxt === false
          ? 'Missing'
          : 'Unverified',
    },
    {
      label: 'sitemap.xml',
      value:
        data.advanced.hasSitemapXml === true
          ? 'Found at domain root (/sitemap.xml)'
          : data.advanced.hasSitemapXml === false
          ? 'Not found at /sitemap.xml'
          : 'Unavailable or blocked',
      status:
        data.advanced.hasSitemapXml === true
          ? 'pass'
          : data.advanced.hasSitemapXml === false
          ? 'warn'
          : 'neutral',
      statusText:
        data.advanced.hasSitemapXml === true
          ? 'Present'
          : data.advanced.hasSitemapXml === false
          ? 'Not at default path'
          : 'Unverified',
    },
    {
      label: 'Mobile Viewport',
      value: data.advanced.viewport,
      status: data.advanced.viewport !== 'Missing' ? 'pass' : 'warn',
      statusText: data.advanced.viewport !== 'Missing' ? 'Configured' : 'Missing',
    },
    {
      label: 'HTML Language (lang)',
      value: data.advanced.lang,
      status: data.advanced.lang !== 'Missing' ? 'pass' : 'warn',
      statusText: data.advanced.lang !== 'Missing' ? 'Declared' : 'Missing',
    },
    {
      label: 'Character Encoding',
      value: data.advanced.charset,
      status: data.advanced.charset !== 'Missing' ? 'pass' : 'warn',
      statusText: data.advanced.charset !== 'Missing' ? 'Declared' : 'Missing',
    },
    {
      label: 'Favicon',
      value: data.advanced.favicon,
      status: data.advanced.favicon !== 'Missing' ? 'pass' : 'neutral',
      statusText: data.advanced.favicon !== 'Missing' ? 'Present' : 'Not declared',
    },
    {
      label: 'Hreflang Alternates',
      value:
        data.advanced.hreflangCount > 0
          ? `${data.advanced.hreflangCount} international alternate link(s)`
          : 'None detected (single-locale page)',
      status: 'neutral',
      statusText: data.advanced.hreflangCount > 0 ? 'Multi-region' : 'Single-region',
    },
    {
      label: 'Rendering Mode',
      value: data.isSPA
        ? 'Client-side JavaScript app shell detected'
        : 'Server-rendered / static HTML content detected',
      status: data.isSPA ? 'warn' : 'pass',
      statusText: data.isSPA ? 'CSR / SPA' : 'Crawl-ready HTML',
    },
  ];

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
      <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
        <h3 className="font-display text-sm font-semibold text-slate-900">
          Technical & Crawlability Diagnostics
        </h3>
      </div>
      <dl className="divide-y divide-slate-200">
        {rows.map((row) => (
          <div
            key={row.label}
            className="px-5 py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 items-center"
          >
            <dt className="md:col-span-3 text-sm font-medium text-slate-700">{row.label}</dt>
            <dd className="md:col-span-7 text-xs sm:text-sm font-mono text-slate-600 break-all tabular-nums">
              {row.value}
            </dd>
            <dd className="md:col-span-2 md:text-right">
              {row.status === 'pass' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {row.statusText}
                </span>
              )}
              {row.status === 'warn' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {row.statusText}
                </span>
              )}
              {row.status === 'fail' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {row.statusText}
                </span>
              )}
              {row.status === 'neutral' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
                  <Minus className="w-3.5 h-3.5" />
                  {row.statusText}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
