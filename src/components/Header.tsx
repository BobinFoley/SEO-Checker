import { useState } from 'react';
import type { User } from 'firebase/auth';
import { History, LogOut, Users } from 'lucide-react';
import type { AuditTab } from '../types/seo';

interface HeaderProps {
  user: User | null;
  isAdmin: boolean;
  authReady: boolean;
  hasReport: boolean;
  savedCount: number;
  leadsCount: number;
  activeTab: AuditTab;
  onResetWorkspace: () => void;
  onSelectTab: (tab: AuditTab) => void;
  onToggleHistory: () => void;
  onToggleLeads: () => void;
  onLogin: () => void;
  onLogout: () => void;
}

export function Header({
  user,
  isAdmin,
  authReady,
  hasReport,
  savedCount,
  leadsCount,
  activeTab,
  onResetWorkspace,
  onSelectTab,
  onToggleHistory,
  onToggleLeads,
  onLogin,
  onLogout,
}: HeaderProps) {
  const [logoError, setLogoError] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand mark */}
        <button
          type="button"
          onClick={onResetWorkspace}
          className="flex items-center gap-2.5 text-left shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-md cursor-pointer"
          aria-label="Get Calls AI SEO Checker Home"
        >
          {!logoError ? (
            <span className="h-14 overflow-hidden flex items-center">
              <img
                src="/logo.png"
                alt="Get Calls AI"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-24 w-auto object-contain"
              />
            </span>
          ) : (
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              Get Calls AI
            </span>
          )}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium">
          <button
            type="button"
            onClick={() => (hasReport ? onSelectTab('Overview') : onResetWorkspace())}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
              !hasReport || activeTab === 'Overview'
                ? 'text-slate-900 border-b-2 border-teal-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Site Audit
          </button>
          <button
            type="button"
            onClick={() => (hasReport ? onSelectTab('Action Plan') : onResetWorkspace())}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
              hasReport && activeTab === 'Action Plan'
                ? 'text-slate-900 border-b-2 border-teal-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Action Plan
          </button>
          <button
            type="button"
            onClick={() => (hasReport ? onSelectTab('Technical') : onResetWorkspace())}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
              hasReport && activeTab === 'Technical'
                ? 'text-slate-900 border-b-2 border-teal-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Technical
          </button>
          <button
            type="button"
            onClick={user ? onToggleHistory : onLogin}
            className="whitespace-nowrap shrink-0 py-1 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            Saved Reports{user && savedCount > 0 ? ` (${savedCount})` : ''}
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={onToggleLeads}
              className="whitespace-nowrap shrink-0 py-1 text-teal-700 hover:text-teal-900 transition-colors cursor-pointer"
            >
              Leads{leadsCount > 0 ? ` (${leadsCount})` : ''}
            </button>
          )}
        </nav>

        {/* Zone 3: Single primary action or compact user menu */}
        <div className="flex items-center gap-3 shrink-0">
          {!authReady ? (
            <div className="h-9 w-28 rounded-lg bg-slate-100 animate-pulse" aria-hidden="true" />
          ) : user ? (
            <div className="flex items-center gap-2.5">
              {isAdmin && (
                <button
                  type="button"
                  onClick={onToggleLeads}
                  className="md:hidden inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-teal-200 text-xs font-medium text-teal-700 hover:bg-teal-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label="Open verified leads"
                >
                  <Users className="w-4 h-4" />
                  <span className="tabular-nums">{leadsCount}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onToggleHistory}
                className="md:hidden inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="Open saved reports"
              >
                <History className="w-4 h-4" />
                <span className="tabular-nums">{savedCount}</span>
              </button>
              <div className="flex items-center gap-2.5 pl-1">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Account avatar'}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-teal-700 text-white text-xs font-semibold flex items-center justify-center">
                    {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden lg:block text-sm font-medium text-slate-700 max-w-[140px] truncate">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onLogin}
              className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
