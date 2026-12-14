/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Check,
  ClipboardList,
  Code,
  Download,
  Heading,
  Image as ImageIcon,
  Link as LinkIcon,
  Lock,
  Printer,
  RefreshCw,
  Save,
  Settings,
  Share2,
} from 'lucide-react';
import type { AuditTab, SeoData, SeoReport } from './types/seo';
import {
  auth,
  deleteUserReport,
  fetchUserReports,
  saveUserReport,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
} from './lib/firebase';
import { analyzeSeoScore, getHostname, normalizeSeoData } from './lib/seoScore';
import { downloadMarkdownReport } from './lib/exportReport';
import { Header } from './components/Header';
import { UrlAuditBar } from './components/UrlAuditBar';
import { EmptyState } from './components/EmptyState';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { HistoryDrawer } from './components/HistoryDrawer';
import { OverviewTab } from './components/OverviewTab';
import { ActionPlanTab } from './components/ActionPlanTab';
import { HeadingsTab } from './components/HeadingsTab';
import { LinksTab } from './components/LinksTab';
import { ImagesTab } from './components/ImagesTab';
import { SchemaTab } from './components/SchemaTab';
import { SocialTab } from './components/SocialTab';
import { TechnicalTab } from './components/TechnicalTab';

const TABS: { id: AuditTab; icon: typeof BookOpen }[] = [
  { id: 'Overview', icon: BookOpen },
  { id: 'Action Plan', icon: ClipboardList },
  { id: 'Headings', icon: Heading },
  { id: 'Links', icon: LinkIcon },
  { id: 'Images', icon: ImageIcon },
  { id: 'Schema', icon: Code },
  { id: 'Social', icon: Share2 },
  { id: 'Technical', icon: Settings },
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SeoData | null>(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<AuditTab>('Overview');

  const [savedReports, setSavedReports] = useState<SeoReport[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const [statusNotice, setStatusNotice] = useState('');

  useEffect(() => {
    void testFirestoreConnection();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        void loadHistory(currentUser.uid);
      } else {
        setSavedReports([]);
      }
    });
    return () => unsubscribe();
  }, []);

  const loadHistory = async (userId: string) => {
    setHistoryLoading(true);
    try {
      const reports = await fetchUserReports(userId);
      setSavedReports(reports);
    } catch {
      setStatusNotice('Could not load saved reports. Please try refreshing.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleLogin = async () => {
    setStatusNotice('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        return;
      }
      if (msg.includes('unauthorized-domain')) {
        setStatusNotice(
          `Google sign-in is not enabled for ${window.location.hostname} yet. Add this domain under Authorized domains in Firebase Authentication settings.`
        );
      } else if (msg.includes('popup-blocked')) {
        setStatusNotice('Google sign-in was blocked by your browser. Please allow popups and try again.');
      } else {
        setStatusNotice('Google sign-in could not complete. Please try again.');
      }
    }
  };

  const handleLogout = async () => {
    await signOutUser();
    setShowHistory(false);
    setSaveStatus('idle');
  };

  const handleAnalyze = async (urlOverride?: string) => {
    const target = (urlOverride ?? urlInput).trim();
    if (!target) return;

    setLoading(true);
    setError('');
    setStatusNotice('');
    setSaveStatus('idle');

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: target }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof payload.error === 'string'
            ? payload.error
            : 'Unable to analyze that URL. Verify the address and try again.'
        );
      }

      const normalized = normalizeSeoData(payload);
      setData(normalized);
      setUrlInput(normalized.finalUrl);
      setActiveTab('Overview');
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveReport = async () => {
    if (!user || !data) return;
    setIsSaving(true);
    setSaveStatus('idle');
    setStatusNotice('');

    try {
      await saveUserReport(user.uid, data);
      await loadHistory(user.uid);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch {
      setSaveStatus('error');
      setStatusNotice('Could not save this report to your account history.');
      setTimeout(() => setSaveStatus('idle'), 4000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!user) return;
    try {
      await deleteUserReport(reportId);
      setSavedReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch {
      setStatusNotice('Could not delete that saved report.');
    }
  };

  const handleSelectSavedReport = (report: SeoReport) => {
    setError('');
    setStatusNotice('');
    setSaveStatus('idle');
    setUrlInput(report.finalUrl || report.url);
    setData(report);
    setActiveTab('Overview');
  };

  const breakdown = useMemo(() => (data ? analyzeSeoScore(data) : null), [data]);

  const previousScoreForUrl = useMemo(() => {
    if (!data || savedReports.length === 0) return null;
    const targetHost = getHostname(data.finalUrl);
    const matching = savedReports.find(
      (r) =>
        (r.finalUrl === data.finalUrl || r.url === data.url || getHostname(r.url) === targetHost) &&
        r.analyzedAt !== data.analyzedAt
    );
    return matching ? matching.score : null;
  }, [data, savedReports]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Header
        user={user}
        authReady={authReady}
        hasReport={Boolean(data)}
        savedCount={savedReports.length}
        activeTab={activeTab}
        onResetWorkspace={() => {
          setData(null);
          setError('');
          setActiveTab('Overview');
        }}
        onSelectTab={setActiveTab}
        onToggleHistory={() => setShowHistory((v) => !v)}
        onLogin={handleLogin}
        onLogout={handleLogout}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <UrlAuditBar
          value={urlInput}
          loading={loading}
          onChange={setUrlInput}
          onSubmit={handleAnalyze}
        />

        {statusNotice && (
          <div className="px-4 py-3 rounded-xl border border-amber-200 bg-amber-50 text-sm text-amber-900 flex items-center justify-between gap-4 no-print">
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice('')}
              className="text-xs font-medium text-amber-800 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl border border-red-200 bg-red-50 text-red-800 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-sm leading-relaxed">{error}</div>
          </div>
        )}

        {loading && <LoadingSkeleton />}

        {!loading && !data && (
          <EmptyState recentReports={savedReports} onLoadReport={handleSelectSavedReport} />
        )}

        {!loading && data && breakdown && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {/* Report Header Bar */}
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                  <span>{getHostname(data.finalUrl)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">HTTP {data.httpStatus}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {new Date(data.analyzedAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <h1 className="mt-1 font-display text-lg font-bold text-slate-900 truncate">
                  {data.title !== 'Missing' ? data.title : data.finalUrl}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
                <button
                  type="button"
                  onClick={() => handleAnalyze(data.finalUrl)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Re-run
                </button>
                <button
                  type="button"
                  onClick={() => downloadMarkdownReport(data, breakdown)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export MD
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                {user ? (
                  <button
                    type="button"
                    onClick={handleSaveReport}
                    disabled={isSaving || saveStatus === 'saved'}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      saveStatus === 'saved'
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                        : 'bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-60'
                    }`}
                  >
                    {saveStatus === 'saved' ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Saved
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" />
                        {isSaving ? 'Saving...' : 'Save Report'}
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleLogin}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Sign in to Save
                  </button>
                )}
              </div>
            </div>

            {data.isSPA && (
              <div className="px-5 sm:px-6 py-3.5 bg-amber-50/80 border-b border-amber-200 flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                  <span className="font-semibold">Client-side JavaScript app detected:</span> This
                  page appears to render content in the browser after initial HTML loads. Raw HTML
                  crawlers may see fewer headings, words, and links unless server-side rendering or
                  prerendering is enabled.
                </div>
              </div>
            )}

            {/* Tab Bar */}
            <div className="border-b border-slate-200 bg-slate-50/60 px-4 sm:px-6 no-print">
              <nav
                aria-label="Audit sections"
                className="flex items-center gap-1 overflow-x-auto subtle-scrollbar -mb-px"
              >
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  const issueCount =
                    tab.id === 'Action Plan'
                      ? breakdown.criticalCount + breakdown.warningCount
                      : null;

                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-2 px-3.5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'border-teal-700 text-teal-800'
                          : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{tab.id}</span>
                      {tab.id === 'Action Plan' && !user && (
                        <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      )}
                      {issueCount !== null && issueCount > 0 && (
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          ({issueCount})
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Active Tab Panel */}
            <div className="p-5 sm:p-6">
              {activeTab === 'Overview' && (
                <OverviewTab
                  key={`overview-${data.finalUrl}-${data.analyzedAt}`}
                  data={data}
                  breakdown={breakdown}
                  previousScore={previousScoreForUrl}
                  onNavigateTab={setActiveTab}
                />
              )}
              {activeTab === 'Action Plan' && (
                <ActionPlanTab
                  key={`plan-${data.finalUrl}-${data.analyzedAt}`}
                  user={user}
                  breakdown={breakdown}
                  onLogin={handleLogin}
                />
              )}
              {activeTab === 'Headings' && (
                <HeadingsTab key={`headings-${data.finalUrl}-${data.analyzedAt}`} data={data} />
              )}
              {activeTab === 'Links' && (
                <LinksTab key={`links-${data.finalUrl}-${data.analyzedAt}`} data={data} />
              )}
              {activeTab === 'Images' && (
                <ImagesTab key={`images-${data.finalUrl}-${data.analyzedAt}`} data={data} />
              )}
              {activeTab === 'Schema' && (
                <SchemaTab key={`schema-${data.finalUrl}-${data.analyzedAt}`} data={data} />
              )}
              {activeTab === 'Social' && (
                <SocialTab key={`social-${data.finalUrl}-${data.analyzedAt}`} data={data} />
              )}
              {activeTab === 'Technical' && (
                <TechnicalTab key={`tech-${data.finalUrl}-${data.analyzedAt}`} data={data} />
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Get Calls AI SEO Checker</span>
          <span>Live HTML crawl diagnostics · Sign in with Google to save audit history</span>
        </div>
      </footer>

      <HistoryDrawer
        open={showHistory}
        reports={savedReports}
        loading={historyLoading}
        onClose={() => setShowHistory(false)}
        onSelect={handleSelectSavedReport}
        onDelete={handleDeleteReport}
      />
    </div>
  );
}
