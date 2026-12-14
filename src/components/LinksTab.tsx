import { useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import type { SeoData } from '../types/seo';

interface LinksTabProps {
  data: SeoData;
}

type LinkFilter = 'all' | 'internal' | 'external' | 'nofollow' | 'empty';

export function LinksTab({ data }: LinksTabProps) {
  const [filter, setFilter] = useState<LinkFilter>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.links.items.filter((item) => {
      if (filter === 'internal' && item.type !== 'internal') return false;
      if (filter === 'external' && item.type !== 'external') return false;
      if (filter === 'nofollow' && !item.nofollow) return false;
      if (filter === 'empty' && item.text !== '(No anchor text)') return false;
      if (q && !item.href.toLowerCase().includes(q) && !item.text.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [data.links.items, filter, search]);

  return (
    <div className="space-y-6">
      {/* 4-Stat Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-white">
        <div className="p-4">
          <div className="text-xs text-slate-500">Total Valid Links</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {data.links.total}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Internal Links</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-teal-700 tabular-nums">
            {data.links.internal}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">External Links</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {data.links.external}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Nofollow · Empty Anchor</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {data.links.nofollow}{' '}
            <span className="text-base font-normal text-slate-400">·</span>{' '}
            <span className={data.links.emptyAnchor > 0 ? 'text-amber-700' : 'text-slate-900'}>
              {data.links.emptyAnchor}
            </span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto subtle-scrollbar self-start">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'internal', label: 'Internal' },
              { id: 'external', label: 'External' },
              { id: 'nofollow', label: 'Nofollow' },
              { id: 'empty', label: 'Empty Anchor' },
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
            placeholder="Search anchor text or URL..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
          />
        </div>
      </div>

      {/* Links Data Table */}
      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {data.links.items.length === 0
              ? 'No detailed link inventory available for this report.'
              : 'No links match your active filter.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-4 py-3">Anchor Text</th>
                  <th className="px-4 py-3">Destination URL</th>
                  <th className="px-4 py-3 whitespace-nowrap">Scope</th>
                  <th className="px-4 py-3 whitespace-nowrap">Attributes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((link, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 max-w-[220px] truncate text-slate-900 font-medium">
                      {link.text === '(No anchor text)' ? (
                        <span className="italic text-amber-700 font-normal">(No anchor text)</span>
                      ) : (
                        link.text
                      )}
                    </td>
                    <td className="px-4 py-2.5 max-w-[360px] truncate font-mono text-xs text-slate-600">
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-teal-700 hover:underline"
                      >
                        <span className="truncate">{link.href}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </td>
                    <td className="px-4 py-2.5 text-xs font-medium whitespace-nowrap">
                      <span className={link.type === 'internal' ? 'text-teal-700' : 'text-slate-600'}>
                        {link.type === 'internal' ? 'Internal' : 'External'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs font-mono text-slate-500 whitespace-nowrap">
                      {[link.nofollow ? 'nofollow' : 'follow', link.target || null]
                        .filter(Boolean)
                        .join(' · ')}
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
