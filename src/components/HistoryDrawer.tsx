import { useMemo, useState } from 'react';
import { Search, Trash2, X } from 'lucide-react';
import type { SeoReport } from '../types/seo';
import { getHostname } from '../lib/seoScore';

interface HistoryDrawerProps {
  open: boolean;
  reports: SeoReport[];
  loading: boolean;
  onClose: () => void;
  onSelect: (report: SeoReport) => void;
  onDelete: (reportId: string) => void;
}

export function HistoryDrawer({
  open,
  reports,
  loading,
  onClose,
  onSelect,
  onDelete,
}: HistoryDrawerProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter(
      (r) =>
        r.url.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        getHostname(r.url).toLowerCase().includes(q)
    );
  }, [reports, search]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print" role="dialog" aria-modal="true" aria-label="Saved SEO reports">
      <div
        className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-md bg-white border-l border-slate-200 h-full flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">Saved Reports</h2>
            <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
              {reports.length} stored in your account
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved reports"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-200">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter saved URLs or titles..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto subtle-scrollbar divide-y divide-slate-200">
          {loading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-14 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900">
                {reports.length === 0 ? 'No saved reports yet' : 'No matching reports'}
              </p>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                {reports.length === 0
                  ? 'Run an audit and click "Save Report" to track score progress over time.'
                  : 'Try a different domain or keyword.'}
              </p>
            </div>
          ) : (
            filtered.map((report) => (
              <div
                key={report.id}
                className="group px-5 py-3.5 hover:bg-slate-50 transition-colors flex items-start justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelect(report);
                    onClose();
                  }}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900 truncate">
                      {report.title !== 'Missing' ? report.title : getHostname(report.url)}
                    </span>
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                        report.score >= 80
                          ? 'text-emerald-700'
                          : report.score >= 55
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    >
                      {report.score}/100
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs font-mono text-slate-500 truncate">
                    {report.url}
                  </div>
                  <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                    {new Date(report.createdAt).toLocaleDateString()} · {new Date(report.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(report.id)}
                  aria-label={`Delete saved report for ${report.url}`}
                  className="p-1.5 rounded-md text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
