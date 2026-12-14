import { useMemo, useState } from 'react';
import { Download, Search, X } from 'lucide-react';
import type { UserLead } from '../lib/firebase';

interface LeadsDrawerProps {
  open: boolean;
  leads: UserLead[];
  loading: boolean;
  onClose: () => void;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadLeadsCsv(leads: UserLead[]) {
  const headers = ['Email', 'Name', 'Audits Run', 'Last Audited URL', 'Last Active', 'First Signed In'];
  const rows = leads.map((lead) => [
    escapeCsvCell(lead.email),
    escapeCsvCell(lead.displayName),
    escapeCsvCell(lead.auditCount),
    escapeCsvCell(lead.lastAuditedUrl),
    escapeCsvCell(new Date(lead.lastAuditAt).toISOString()),
    escapeCsvCell(new Date(lead.createdAt).toISOString()),
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `seo-checker-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function LeadsDrawer({ open, leads, loading, onClose }: LeadsDrawerProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter(
      (l) =>
        l.email.toLowerCase().includes(q) ||
        l.displayName.toLowerCase().includes(q) ||
        l.lastAuditedUrl.toLowerCase().includes(q)
    );
  }, [leads, search]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Captured verified leads"
    >
      <div
        className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-lg bg-white border-l border-slate-200 h-full flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">Verified Leads</h2>
            <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
              {leads.length} verified Google account{leads.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={leads.length === 0}
              onClick={() => downloadLeadsCsv(filtered)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close verified leads"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 border-b border-slate-200">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by email, name, or audited URL..."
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
                {leads.length === 0 ? 'No verified leads captured yet' : 'No matching leads'}
              </p>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Every visitor who verifies with Google to run an SEO audit appears here automatically.
              </p>
            </div>
          ) : (
            filtered.map((lead) => (
              <div key={lead.uid} className="px-5 py-3.5 hover:bg-slate-50 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {lead.email}
                    </div>
                    {lead.displayName && (
                      <div className="text-xs text-slate-500 truncate">{lead.displayName}</div>
                    )}
                  </div>
                  <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums shrink-0">
                    {lead.auditCount} audit{lead.auditCount === 1 ? '' : 's'}
                  </span>
                </div>
                {lead.lastAuditedUrl && (
                  <div className="mt-1 text-xs font-mono text-slate-600 truncate">
                    {lead.lastAuditedUrl}
                  </div>
                )}
                <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                  Last active {new Date(lead.lastAuditAt).toLocaleDateString()} · Joined{' '}
                  {new Date(lead.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
