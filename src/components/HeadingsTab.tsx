import { useMemo, useState } from 'react';
import { AlertTriangle, Search } from 'lucide-react';
import type { HeadingLevel, SeoData } from '../types/seo';
import { detectHeadingSkips } from '../lib/seoScore';

interface HeadingsTabProps {
  data: SeoData;
}

const LEVELS: HeadingLevel[] = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];

const INDENT_CLASS: Record<HeadingLevel, string> = {
  h1: 'pl-0',
  h2: 'pl-4 sm:pl-6',
  h3: 'pl-8 sm:pl-12',
  h4: 'pl-10 sm:pl-16',
  h5: 'pl-12 sm:pl-20',
  h6: 'pl-14 sm:pl-24',
};

export function HeadingsTab({ data }: HeadingsTabProps) {
  const [levelFilter, setLevelFilter] = useState<'all' | HeadingLevel>('all');
  const [search, setSearch] = useState('');

  const skips = useMemo(() => detectHeadingSkips(data.headings), [data.headings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.headings.filter((h) => {
      if (levelFilter !== 'all' && h.level !== levelFilter) return false;
      if (q && !h.text.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data.headings, levelFilter, search]);

  return (
    <div className="space-y-6">
      {/* Level counts */}
      <div className="grid grid-cols-3 sm:grid-cols-6 border border-slate-200 rounded-xl overflow-hidden divide-x divide-y sm:divide-y-0 divide-slate-200 bg-white">
        {LEVELS.map((lvl) => {
          const count = data.headingCounts[lvl];
          const isSelected = levelFilter === lvl;
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(isSelected ? 'all' : lvl)}
              className={`p-3.5 text-left transition-colors cursor-pointer ${
                isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
              }`}
            >
              <div className="font-mono text-xs font-medium text-slate-500 uppercase">{lvl}</div>
              <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                {count}
              </div>
            </button>
          );
        })}
      </div>

      {skips.length > 0 && (
        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-900">
            <div className="font-semibold">Heading hierarchy skips detected</div>
            <ul className="mt-1 space-y-0.5 text-xs text-amber-800">
              {skips.map((msg, i) => (
                <li key={i}>{msg}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Filter toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search heading text..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
          />
        </div>
        <div className="text-xs font-mono text-slate-500 tabular-nums">
          Showing {filtered.length} of {data.headings.length} headings
          {levelFilter !== 'all' && (
            <>
              {' · '}
              <button
                type="button"
                onClick={() => setLevelFilter('all')}
                className="text-teal-700 hover:underline cursor-pointer"
              >
                Clear {levelFilter.toUpperCase()} filter
              </button>
            </>
          )}
        </div>
      </div>

      {/* Outline */}
      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {data.headings.length === 0
              ? 'No HTML headings (H1–H6) were found in this document.'
              : 'No headings match your current search or level filter.'}
          </div>
        ) : (
          filtered.map((h, idx) => (
            <div key={idx} className="px-5 py-3 hover:bg-slate-50/70 transition-colors">
              <div className={`flex items-baseline gap-3 ${INDENT_CLASS[h.level]}`}>
                <span
                  className={`font-mono text-xs font-semibold uppercase w-7 shrink-0 ${
                    h.level === 'h1'
                      ? 'text-teal-700'
                      : h.level === 'h2'
                      ? 'text-slate-900'
                      : 'text-slate-500'
                  }`}
                >
                  {h.level}
                </span>
                <span
                  className={`text-sm break-words ${
                    h.level === 'h1'
                      ? 'font-semibold text-slate-900'
                      : h.level === 'h2'
                      ? 'font-medium text-slate-800'
                      : 'text-slate-600'
                  }`}
                >
                  {h.text || <span className="italic text-slate-400">(Empty heading tag)</span>}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
