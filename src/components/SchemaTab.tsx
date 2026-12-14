import { useState } from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';
import type { SeoData } from '../types/seo';

interface SchemaTabProps {
  data: SeoData;
}

export function SchemaTab({ data }: SchemaTabProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleCopy = async (idx: number, obj: Record<string, unknown>) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(obj, null, 2));
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx((curr) => (curr === idx ? null : curr)), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  const hasRawBlocks =
    data.schema.length > 0 &&
    data.schema.some((entry) => '@context' in entry || '@type' in entry || '@graph' in entry);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900">
            Structured Data (JSON-LD)
          </h3>
          <p className="mt-0.5 text-sm text-slate-600">
            Schema.org markup helps search engines understand entities and qualify pages for rich
            results.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-600 tabular-nums">
          {data.schemaCount} block{data.schemaCount === 1 ? '' : 's'}
          {data.schemaTypes.length > 0 && ` · ${data.schemaTypes.join(', ')}`}
        </div>
      </div>

      {data.schemaErrors > 0 && (
        <div className="p-4 rounded-xl border border-red-200 bg-red-50 flex items-start gap-3 text-sm text-red-800">
          <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
          <div>
            Found{' '}
            <span className="font-mono font-semibold tabular-nums">{data.schemaErrors}</span>{' '}
            malformed JSON-LD script block{data.schemaErrors === 1 ? '' : 's'} that could not be
            parsed. Fix syntax errors so search engines can read your structured data.
          </div>
        </div>
      )}

      {data.schemaCount === 0 && data.schemaSummaries.length === 0 ? (
        <div className="p-8 border border-slate-200 rounded-xl bg-slate-50/50 text-center">
          <p className="text-sm font-medium text-slate-900">No JSON-LD structured data detected</p>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Add an Organization, LocalBusiness, Product, FAQPage, or Article JSON-LD block to
            strengthen entity signals. See the Action Plan tab for a starter template.
          </p>
        </div>
      ) : hasRawBlocks ? (
        <div className="space-y-4">
          {data.schema.map((schemaObj, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden"
            >
              <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span className="font-mono">
                  JSON-LD Block #{idx + 1}
                  {typeof schemaObj['@type'] === 'string' ? ` · ${schemaObj['@type']}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(idx, schemaObj)}
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  {copiedIdx === idx ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy JSON
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 text-xs font-mono text-teal-300 overflow-x-auto subtle-scrollbar leading-relaxed max-h-[420px]">
                <code>{JSON.stringify(schemaObj, null, 2)}</code>
              </pre>
            </div>
          ))}
        </div>
      ) : (
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white divide-y divide-slate-200">
          {data.schemaSummaries.map((summary, idx) => (
            <div key={idx} className="px-5 py-3.5 flex items-center justify-between gap-4">
              <span className="font-mono text-sm font-semibold text-teal-700">{summary.type}</span>
              <span className="text-sm text-slate-600 truncate">
                {summary.name || 'Saved schema entity summary'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
