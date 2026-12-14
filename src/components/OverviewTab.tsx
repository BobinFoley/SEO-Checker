import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Monitor,
  Smartphone,
} from 'lucide-react';
import type { AuditTab, ScoreBreakdown, SeoData } from '../types/seo';
import { formatBytes, getHostname } from '../lib/seoScore';
import { ScoreRing } from './ScoreRing';

interface OverviewTabProps {
  data: SeoData;
  breakdown: ScoreBreakdown;
  previousScore?: number | null;
  onNavigateTab: (tab: AuditTab) => void;
}

function StatusLabel({
  status,
  text,
}: {
  status: 'pass' | 'warn' | 'fail';
  text: string;
}) {
  if (status === 'pass') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        {text}
      </span>
    );
  }
  if (status === 'warn') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        {text}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      {text}
    </span>
  );
}

export function OverviewTab({
  data,
  breakdown,
  previousScore,
  onNavigateTab,
}: OverviewTabProps) {
  const [serpDevice, setSerpDevice] = useState<'desktop' | 'mobile'>('desktop');

  const titleLen = data.title !== 'Missing' ? data.title.length : 0;
  const descLen = data.description !== 'Missing' ? data.description.length : 0;

  const titleStatus: 'pass' | 'warn' | 'fail' =
    data.title === 'Missing' ? 'fail' : titleLen >= 30 && titleLen <= 60 ? 'pass' : 'warn';

  const descStatus: 'pass' | 'warn' | 'fail' =
    data.description === 'Missing' ? 'fail' : descLen >= 120 && descLen <= 160 ? 'pass' : 'warn';

  const canonicalStatus: 'pass' | 'warn' = data.canonical !== 'Missing' ? 'pass' : 'warn';
  const isSelfCanonical =
    data.canonical !== 'Missing' &&
    data.canonical.replace(/\/$/, '') === data.finalUrl.replace(/\/$/, '');

  const serpTitle =
    data.title !== 'Missing'
      ? data.title.length > 60
        ? `${data.title.slice(0, 57)}...`
        : data.title
      : `${getHostname(data.finalUrl)} (Missing Title Tag)`;

  const serpDesc =
    data.description !== 'Missing'
      ? data.description.length > (serpDevice === 'mobile' ? 120 : 160)
        ? `${data.description.slice(0, serpDevice === 'mobile' ? 117 : 157)}...`
        : data.description
      : 'No meta description is set for this page. Search engines will automatically generate an excerpt from visible body copy.';

  let displayPath = getHostname(data.finalUrl);
  try {
    const u = new URL(data.finalUrl);
    const segments = u.pathname.split('/').filter(Boolean);
    if (segments.length > 0) {
      displayPath = `${u.hostname} › ${segments.slice(0, 3).join(' › ')}`;
    } else {
      displayPath = u.hostname;
    }
  } catch {
    // fallback
  }

  return (
    <div className="space-y-8">
      {/* Score & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <ScoreRing breakdown={breakdown} previousScore={previousScore} />
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigateTab('Action Plan')}
              className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              View prioritized action plan ({breakdown.criticalCount + breakdown.warningCount} fixes)
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
          {breakdown.categories.map((cat) => (
            <div key={cat.id} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">{cat.id}</span>
                <span className="font-mono tabular-nums text-slate-600">
                  {cat.score}/{cat.maxScore}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    cat.percentage >= 80
                      ? 'bg-emerald-600'
                      : cat.percentage >= 55
                      ? 'bg-amber-500'
                      : 'bg-red-600'
                  }`}
                  style={{ width: `${cat.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-slate-50/40">
        <div className="p-4">
          <div className="text-xs text-slate-500">HTTP & Latency</div>
          <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {data.httpStatus}{' '}
            <span className="text-xs font-normal text-slate-500">
              · {data.responseTimeMs > 0 ? `${data.responseTimeMs} ms` : 'Saved'}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {data.htmlSizeBytes > 0 ? formatBytes(data.htmlSizeBytes) : '—'} ·{' '}
            {data.redirectCount} redirect{data.redirectCount === 1 ? '' : 's'}
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-500">Content Depth</div>
          <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {data.content.wordCount.toLocaleString()}{' '}
            <span className="text-xs font-normal text-slate-500">words</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {data.content.readingTimeMin} min read · {data.content.textHtmlRatio}% text ratio
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-500">Links & Headings</div>
          <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {data.links.total}{' '}
            <span className="text-xs font-normal text-slate-500">links</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {data.links.internal} int · {data.links.external} ext · {data.headings.length} headings
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-500">Image Alt Coverage</div>
          <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {data.images.total === 0
              ? '100%'
              : `${Math.round(
                  ((data.images.total - data.images.missingAlt) / data.images.total) * 100
                )}%`}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {data.images.total - data.images.missingAlt}/{data.images.total} with alt ·{' '}
            {data.schemaCount} schema
          </div>
        </div>
      </div>

      {/* Live Google SERP Preview */}
      <section className="border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Google Search Snippet Preview
            </h3>
            <p className="text-xs text-slate-500">
              Estimated rendering based on extracted title, URL path, and meta description
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setSerpDevice('desktop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                serpDevice === 'desktop'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setSerpDevice('mobile')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                serpDevice === 'mobile'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Mobile
            </button>
          </div>
        </div>

        <div className="p-6 bg-white">
          <div className={serpDevice === 'mobile' ? 'max-w-[360px]' : 'max-w-[620px]'}>
            <div className="flex items-center gap-2.5">
              {data.advanced.favicon !== 'Missing' ? (
                <img
                  src={data.advanced.favicon}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="w-5 h-5 rounded-full object-contain border border-slate-200 bg-slate-50 shrink-0"
                />
              ) : (
                <div className="w-5 h-5 rounded-full bg-slate-100 border border-slate-200 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-medium text-slate-800 truncate">
                  {getHostname(data.finalUrl)}
                </div>
                <div className="text-xs text-slate-500 truncate">{displayPath}</div>
              </div>
            </div>
            <div className="mt-1.5 text-lg font-medium text-[#1a0dab] leading-snug hover:underline">
              {serpTitle}
            </div>
            <p className="mt-1 text-sm text-[#4d5156] leading-relaxed">{serpDesc}</p>
          </div>
        </div>
      </section>

      {/* Core Metadata Inspection Table */}
      <section className="border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Core On-Page Metadata
          </h3>
        </div>
        <dl className="divide-y divide-slate-200">
          <div className="px-5 py-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
            <dt className="md:col-span-3 text-sm font-medium text-slate-700">Title Tag</dt>
            <dd className="md:col-span-6 text-sm text-slate-900 break-words">
              {data.title === 'Missing' ? (
                <span className="italic text-slate-400">Missing</span>
              ) : (
                data.title
              )}
            </dd>
            <dd className="md:col-span-3 md:text-right">
              <StatusLabel
                status={titleStatus}
                text={
                  data.title === 'Missing'
                    ? 'Missing'
                    : `${titleLen} chars (30–60 ideal)`
                }
              />
            </dd>
          </div>

          <div className="px-5 py-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
            <dt className="md:col-span-3 text-sm font-medium text-slate-700">Meta Description</dt>
            <dd className="md:col-span-6 text-sm text-slate-900 break-words leading-relaxed">
              {data.description === 'Missing' ? (
                <span className="italic text-slate-400">Missing</span>
              ) : (
                data.description
              )}
            </dd>
            <dd className="md:col-span-3 md:text-right">
              <StatusLabel
                status={descStatus}
                text={
                  data.description === 'Missing'
                    ? 'Missing'
                    : `${descLen} chars (120–160 ideal)`
                }
              />
            </dd>
          </div>

          <div className="px-5 py-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
            <dt className="md:col-span-3 text-sm font-medium text-slate-700">Resolved URL</dt>
            <dd className="md:col-span-6 text-sm font-mono text-teal-700 break-all">
              <a
                href={data.finalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline"
              >
                {data.finalUrl}
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </dd>
            <dd className="md:col-span-3 md:text-right">
              <StatusLabel
                status={data.isIndexable ? 'pass' : 'fail'}
                text={data.isIndexable ? 'Indexable' : 'Blocked (noindex)'}
              />
            </dd>
          </div>

          <div className="px-5 py-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
            <dt className="md:col-span-3 text-sm font-medium text-slate-700">Canonical URL</dt>
            <dd className="md:col-span-6 text-sm font-mono text-slate-700 break-all">
              {data.canonical === 'Missing' ? (
                <span className="font-sans italic text-slate-400">Not declared</span>
              ) : (
                data.canonical
              )}
            </dd>
            <dd className="md:col-span-3 md:text-right">
              <StatusLabel
                status={canonicalStatus}
                text={
                  data.canonical === 'Missing'
                    ? 'Missing'
                    : isSelfCanonical
                    ? 'Self-referencing'
                    : 'Cross-URL canonical'
                }
              />
            </dd>
          </div>

          <div className="px-5 py-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
            <dt className="md:col-span-3 text-sm font-medium text-slate-700">Robots Directives</dt>
            <dd className="md:col-span-6 text-xs font-mono text-slate-700 space-y-1">
              <div>
                <span className="text-slate-500">meta robots:</span> {data.robotsTag}
              </div>
              <div>
                <span className="text-slate-500">X-Robots-Tag:</span> {data.xRobotsTag}
              </div>
            </dd>
            <dd className="md:col-span-3 md:text-right">
              <StatusLabel
                status={data.isIndexable ? 'pass' : 'fail'}
                text={data.isIndexable ? 'Crawlable' : 'Restricted'}
              />
            </dd>
          </div>
        </dl>
      </section>

      {/* Top Keywords */}
      {data.content.topKeywords.length > 0 && (
        <section className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Top Extracted Page Terms
            </h3>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {data.content.wordCount.toLocaleString()} total words
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-white">
                  <th className="px-5 py-2.5">Keyword</th>
                  <th className="px-5 py-2.5 text-right">Occurrences</th>
                  <th className="px-5 py-2.5 text-right">Density</th>
                  <th className="px-5 py-2.5 w-40">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {data.content.topKeywords.map((kw) => (
                  <tr key={kw.word} className="hover:bg-slate-50/70">
                    <td className="px-5 py-2.5 font-medium text-slate-900">{kw.word}</td>
                    <td className="px-5 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                      {kw.count}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono text-slate-600 tabular-nums">
                      {kw.density.toFixed(1)}%
                    </td>
                    <td className="px-5 py-2.5">
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-teal-700"
                          style={{ width: `${Math.min(100, kw.density * 14)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
