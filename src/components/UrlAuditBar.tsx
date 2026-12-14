import React from 'react';
import { Globe, Loader2, Search, X } from 'lucide-react';

interface UrlAuditBarProps {
  value: string;
  loading: boolean;
  onChange: (value: string) => void;
  onSubmit: (urlOverride?: string) => void;
}

const SAMPLE_URLS = [
  'stripe.com',
  'cloudflare.com',
  'github.com',
  'developer.mozilla.org',
];

export function UrlAuditBar({ value, loading, onChange, onSubmit }: UrlAuditBarProps) {
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim() || loading) return;
    onSubmit();
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 no-print">
      <form onSubmit={handleFormSubmit} className="flex flex-col sm:flex-row gap-3">
        <label htmlFor="audit-url-input" className="sr-only">
          Website URL to audit
        </label>
        <div className="relative flex-1">
          <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="audit-url-input"
            type="text"
            inputMode="url"
            autoComplete="url"
            spellCheck={false}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Enter any webpage URL (e.g. stripe.com or https://yourdomain.com/pricing)"
            className="w-full h-11 pl-10 pr-9 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 transition-colors"
          />
          {value && !loading && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Clear URL"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={loading || !value.trim()}
          className="h-11 px-6 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Auditing Page...
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              Run SEO Audit
            </>
          )}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500">
        <span>Try an example:</span>
        {SAMPLE_URLS.map((sample, idx) => (
          <React.Fragment key={sample}>
            {idx > 0 && <span aria-hidden="true" className="text-slate-300">·</span>}
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                onChange(`https://${sample}`);
                onSubmit(`https://${sample}`);
              }}
              className="font-mono text-slate-600 hover:text-teal-700 hover:underline transition-colors cursor-pointer disabled:opacity-50"
            >
              {sample}
            </button>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
