import { ArrowUpRight, Clock } from 'lucide-react';
import type { SeoReport } from '../types/seo';
import { getHostname } from '../lib/seoScore';

interface EmptyStateProps {
  recentReports: SeoReport[];
  onLoadReport: (report: SeoReport) => void;
}

const AUDIT_PILLARS = [
  {
    index: '01',
    title: 'On-Page & SERP Preview',
    description:
      'Checks title length, meta description quality, and renders a live Google search snippet so you see what searchers see.',
  },
  {
    index: '02',
    title: 'Heading & Content Depth',
    description:
      'Maps every H1–H6 tag, flags skipped heading levels, measures word count and text-to-HTML ratio, and surfaces top page terms.',
  },
  {
    index: '03',
    title: 'Crawlability & Technical Signals',
    description:
      'Verifies HTTP status, redirects, response latency, HTTPS, canonical tags, robots directives, robots.txt, and sitemap.xml.',
  },
  {
    index: '04',
    title: 'Links, Images & Accessibility',
    description:
      'Audits internal vs. external links, empty anchors, nofollow usage, missing image alt attributes, and explicit image dimensions.',
  },
  {
    index: '05',
    title: 'JSON-LD Schema & Social Cards',
    description:
      'Parses structured data blocks for syntax issues, inspects OpenGraph and Twitter tags, and previews how shared links render.',
  },
  {
    index: '06',
    title: 'Prioritized Action Plan',
    description:
      'Turns raw HTML diagnostics into a ranked checklist with point-impact estimates and copy-ready HTML fix snippets.',
  },
];

export function EmptyState({ recentReports, onLoadReport }: EmptyStateProps) {
  return (
    <div className="space-y-8">
      <section className="pt-2">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
            Technical SEO audit built for faster rankings
          </h1>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Paste any live webpage URL above to run a real-time HTML crawl. Inspect search snippets,
            heading structure, link equity, image accessibility, structured data, and technical
            crawl directives in seconds.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border border-slate-200 rounded-xl bg-white overflow-hidden divide-y md:divide-y-0 md:gap-px md:bg-slate-200">
          {AUDIT_PILLARS.map((pillar) => (
            <div key={pillar.index} className="bg-white p-6">
              <div className="font-mono text-xs font-medium text-teal-700 tabular-nums">
                {pillar.index}
              </div>
              <h2 className="mt-2 font-display text-base font-semibold text-slate-900">
                {pillar.title}
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{pillar.description}</p>
            </div>
          ))}
        </div>
      </section>

      {recentReports.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" />
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Recent Saved Audits
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {recentReports.length} saved
            </span>
          </div>
          <div className="divide-y divide-slate-200">
            {recentReports.slice(0, 5).map((report) => (
              <button
                key={report.id}
                type="button"
                onClick={() => onLoadReport(report)}
                className="w-full px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">
                    {report.title !== 'Missing' ? report.title : getHostname(report.url)}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 font-mono truncate">
                    {report.url} · {new Date(report.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums ${
                      report.score >= 80
                        ? 'text-emerald-700'
                        : report.score >= 55
                        ? 'text-amber-700'
                        : 'text-red-700'
                    }`}
                  >
                    {report.score}/100
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
