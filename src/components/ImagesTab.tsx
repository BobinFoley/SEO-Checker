import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Image as ImageIcon, Search } from 'lucide-react';
import type { SeoData } from '../types/seo';

interface ImagesTabProps {
  data: SeoData;
}

type ImageFilter = 'all' | 'missing-alt' | 'missing-dimensions';

function ImageThumbnail({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const isRemote = src.startsWith('http://') || src.startsWith('https://');

  if (!isRemote || failed) {
    return (
      <div className="w-12 h-9 rounded border border-slate-200 bg-slate-100 flex items-center justify-center shrink-0 text-slate-400">
        <ImageIcon className="w-4 h-4" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || 'Audited page image preview'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-12 h-9 rounded border border-slate-200 bg-slate-50 object-cover shrink-0"
    />
  );
}

export function ImagesTab({ data }: ImagesTabProps) {
  const [filter, setFilter] = useState<ImageFilter>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.images.items.filter((img) => {
      if (filter === 'missing-alt' && img.hasAlt) return false;
      if (filter === 'missing-dimensions' && img.hasDimensions) return false;
      if (q && !img.src.toLowerCase().includes(q) && !img.alt.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [data.images.items, filter, search]);

  return (
    <div className="space-y-6">
      {/* 4-Stat Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-white">
        <div className="p-4">
          <div className="text-xs text-slate-500">Total Images</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {data.images.total}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Missing Alt Text</div>
          <div
            className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${
              data.images.missingAlt > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {data.images.missingAlt}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Missing Dimensions (CLS)</div>
          <div
            className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${
              data.images.missingDimensions > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {data.images.missingDimensions}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Lazy Loaded</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {data.images.lazyLoaded}
          </div>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'All Images' },
              { id: 'missing-alt', label: 'Missing Alt' },
              { id: 'missing-dimensions', label: 'No Width/Height' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search alt text or image URL..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
          />
        </div>
      </div>

      {/* Table */}
      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {data.images.items.length === 0
              ? 'No image inventory found for this page.'
              : 'No images match the active filter.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-4 py-3">Asset</th>
                  <th className="px-4 py-3">Alt Text</th>
                  <th className="px-4 py-3 whitespace-nowrap">Dimensions</th>
                  <th className="px-4 py-3 whitespace-nowrap">Loading</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((img, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-3 max-w-[300px]">
                        <ImageThumbnail src={img.src} alt={img.alt} />
                        <span className="font-mono text-xs text-slate-600 truncate" title={img.src}>
                          {img.src || '(Missing src)'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 max-w-[260px]">
                      {img.hasAlt ? (
                        <span className="text-slate-900 break-words">{img.alt}</span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          Missing alt
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {img.hasDimensions ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Explicit
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-amber-700">Not set</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {img.loading}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
