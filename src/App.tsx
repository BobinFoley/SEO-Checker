/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, User } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, getDocs, query, where, orderBy, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { BookOpen, Heading, Link, Image as ImageIcon, Code, Share2, Settings, Type, AlignLeft, Globe, Target, Tag, FileCode2, LogOut, Search, Save, Trash2, Menu, X, ArrowRight } from 'lucide-react';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const auth = getAuth(app);

type SeoData = {
  url: string;
  title: string;
  description: string;
  canonical: string;
  robotsTag: string;
  xRobotsTag: string;
  headings: { level: string; text: string }[];
  links: { total: number; internal: number; external: number };
  images: { total: number; missingAlt: number };
  schema: any[];
  social: { og: Record<string, string>; twitter: Record<string, string> };
  advanced: { lang: string; charset: string; viewport: string; favicon: string };
};

type SeoReport = SeoData & {
  id?: string;
  userId: string;
  createdAt: number;
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SeoData | null>(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('Overview');
  const [savedReports, setSavedReports] = useState<SeoReport[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        fetchHistory(u.uid);
      } else {
        setSavedReports([]);
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchHistory = async (userId: string) => {
    try {
      const q = query(collection(db, 'reports'), where('userId', '==', userId));
      const querySnapshot = await getDocs(q);
      const reports: SeoReport[] = [];
      querySnapshot.forEach((doc) => {
        reports.push({ id: doc.id, ...doc.data() } as SeoReport);
      });
      reports.sort((a, b) => b.createdAt - a.createdAt);
      setSavedReports(reports);
    } catch (err) {
      console.error('Failed to fetch history', err);
    }
  };

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error('Login failed', err);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setData(null);
  };

  const handleAnalyze = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!urlInput) return;

    setLoading(true);
    setError('');
    setData(null);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlInput }),
      });
      if (!response.ok) {
        throw new Error('Failed to analyze URL');
      }
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const saveReport = async () => {
    if (!user || !data) return;
    try {
      const reportId = crypto.randomUUID();
      const reportData = {
        userId: user.uid,
        ...data,
        createdAt: Date.now()
      };
      await setDoc(doc(db, 'reports', reportId), reportData);
      fetchHistory(user.uid);
      alert('Report saved successfully!');
    } catch (err) {
      console.error('Failed to save report', err);
      alert('Failed to save report. Please check permissions.');
    }
  };

  const deleteReport = async (reportId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'reports', reportId));
      fetchHistory(user.uid);
    } catch (err) {
      console.error('Failed to delete report', err);
    }
  };

  const loadReport = (report: SeoReport) => {
    setUrlInput(report.url);
    setData(report);
    setShowHistory(false);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-800">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-20 flex justify-between items-center relative">
          <div className="flex items-center text-teal-900 font-bold text-xl z-10">
            <span className="hidden sm:block">SEO Checker</span>
          </div>
          
          <div className="absolute inset-0 flex justify-center items-center pointer-events-none">
            <img src="/logo.png" alt="Get Calls AI Logo" className="h-[100px] sm:h-[120px] w-auto object-contain pointer-events-auto scale-110" onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextElementSibling!.style.display = 'block'; }} />
            <Target className="w-8 h-8 text-teal-600 hidden" />
          </div>

          <div className="flex items-center gap-4 z-10">
            {user ? (
              <>
                <button
                  onClick={() => setShowHistory(!showHistory)}
                  className="text-sm font-medium text-slate-600 hover:text-teal-600 hidden sm:block"
                >
                  My Reports
                </button>
                <div className="flex items-center gap-2 border-l pl-4 border-slate-200">
                  <img src={user.photoURL || ''} alt="avatar" className="w-8 h-8 rounded-full border border-slate-200" />
                  <button onClick={handleLogout} className="text-sm text-slate-500 hover:text-slate-800" title="Sign out">
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
                <button className="sm:hidden text-slate-600" onClick={() => setShowHistory(!showHistory)}>
                  {showHistory ? <X className="w-5 h-5"/> : <Menu className="w-5 h-5" />}
                </button>
              </>
            ) : (
              <button
                onClick={handleLogin}
                className="bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-teal-700 transition"
              >
                Sign in to save reports
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-8 flex flex-col md:flex-row gap-6">
        
        {/* Main Content */}
        <div className="flex-1 flex flex-col gap-6">
          <form onSubmit={handleAnalyze} className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com"
                required
                className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="bg-teal-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-teal-700 transition disabled:opacity-70 disabled:cursor-not-allowed whitespace-nowrap flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Analyzing...
                </>
              ) : (
                'Check URL'
              )}
            </button>
          </form>

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-200">
              {error}
            </div>
          )}

          {data && (
            <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
              {/* Navigation Tabs */}
              <div className="bg-teal-950 text-white p-2">
                <nav className="flex items-center gap-1 overflow-x-auto custom-scrollbar px-2 py-1">
                  {[
                    { id: 'Overview', icon: BookOpen },
                    { id: 'Headings', icon: Heading },
                    { id: 'Links', icon: Link },
                    { id: 'Images', icon: ImageIcon },
                    { id: 'Schema', icon: Code },
                    { id: 'Social', icon: Share2 },
                    { id: 'Advanced', icon: Settings },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-md whitespace-nowrap text-sm font-medium transition-colors ${
                        activeTab === tab.id ? 'bg-white/20 text-white' : 'text-teal-200 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.id}
                    </button>
                  ))}
                </nav>
              </div>

              {/* Tab Content */}
              <div className="p-6">
                {activeTab === 'Overview' && (
                  <div className="flex flex-col gap-6">
                    {/* Title */}
                    <div className="border border-slate-100 bg-white shadow-sm p-5 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-teal-50 text-teal-600 rounded-md">
                            <Type className="w-4 h-4" />
                          </div>
                          <h3 className="font-bold text-slate-800">Title</h3>
                        </div>
                        {data.title !== 'Missing' ? (
                          <div className={`px-3 py-1 rounded-full text-xs font-bold ${data.title.length >= 30 && data.title.length <= 60 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                            {data.title.length} characters
                          </div>
                        ) : (
                          <div className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-500">Missing</div>
                        )}
                      </div>
                      <p className="text-slate-700 text-sm mt-2">{data.title}</p>
                    </div>

                    {/* Description */}
                    <div className="border border-slate-100 bg-white shadow-sm p-5 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-teal-50 text-teal-600 rounded-md">
                            <AlignLeft className="w-4 h-4" />
                          </div>
                          <h3 className="font-bold text-slate-800">Description</h3>
                        </div>
                        {data.description !== 'Missing' ? (
                          <div className={`px-3 py-1 rounded-full text-xs font-bold ${data.description.length >= 70 && data.description.length <= 160 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                            {data.description.length} characters
                          </div>
                        ) : (
                          <div className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-500">Missing</div>
                        )}
                      </div>
                      <p className="text-slate-700 text-sm mt-2">{data.description}</p>
                    </div>

                    {/* URL */}
                    <div className="border border-slate-100 bg-white shadow-sm p-5 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-teal-50 text-teal-600 rounded-md">
                            <Globe className="w-4 h-4" />
                          </div>
                          <h3 className="font-bold text-slate-800">URL</h3>
                        </div>
                        <div className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                          Indexable
                        </div>
                      </div>
                      <a href={data.url} target="_blank" rel="noreferrer" className="text-teal-600 hover:underline text-sm break-all mt-2 block">
                        {data.url}
                      </a>
                    </div>

                    {/* Canonical */}
                    <div className="border border-slate-100 bg-white shadow-sm p-5 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-teal-50 text-teal-600 rounded-md">
                            <Target className="w-4 h-4" />
                          </div>
                          <h3 className="font-bold text-slate-800">Canonical</h3>
                        </div>
                        {data.canonical !== 'Missing' ? (
                          <div className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                            {data.canonical === data.url || data.canonical === data.url + '/' ? 'Self-referencing' : 'Valid'}
                          </div>
                        ) : (
                          <div className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-500">Missing</div>
                        )}
                      </div>
                      <p className="text-slate-700 text-sm break-all mt-2">{data.canonical}</p>
                    </div>

                    {/* Robots Tags Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="border border-slate-100 bg-slate-50/50 p-5 rounded-xl">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className="p-1.5 bg-slate-200/50 text-slate-600 rounded-md">
                              <Tag className="w-4 h-4" />
                            </div>
                            <h3 className="font-bold text-slate-800">Robots Tag</h3>
                          </div>
                        </div>
                        <p className="text-slate-500 text-sm font-medium mt-2">
                          {data.robotsTag}
                        </p>
                      </div>

                      <div className="border border-slate-100 bg-slate-50/50 p-5 rounded-xl">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className="p-1.5 bg-slate-200/50 text-slate-600 rounded-md">
                              <FileCode2 className="w-4 h-4" />
                            </div>
                            <h3 className="font-bold text-slate-800">X-Robots-Tag</h3>
                          </div>
                        </div>
                        <p className="text-slate-500 text-sm font-medium mt-2">
                          {data.xRobotsTag}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                {activeTab === 'Headings' && (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-2 mb-2 border-b border-slate-100 pb-4">
                      <div className="p-1.5 bg-teal-50 text-teal-600 rounded-md"><Heading className="w-4 h-4" /></div>
                      <h3 className="font-bold text-slate-800">Heading Structure</h3>
                      <div className="ml-auto px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold">
                        {data.headings.length} Total
                      </div>
                    </div>
                    {data.headings.length === 0 ? (
                      <p className="text-slate-500 text-sm italic">No headings found on this page.</p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {data.headings.map((h, idx) => (
                          <div key={idx} className="flex gap-4 p-3 bg-slate-50 rounded-lg border border-slate-100 items-start">
                            <span className={`text-xs font-bold px-2 py-1 rounded min-w-[36px] text-center
                              ${h.level === 'h1' ? 'bg-teal-100 text-teal-700' : 
                                h.level === 'h2' ? 'bg-blue-100 text-blue-700' : 
                                h.level === 'h3' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                              {h.level.toUpperCase()}
                            </span>
                            <span className="text-sm text-slate-700 mt-0.5 break-words">{h.text || <span className="italic text-slate-400">Empty heading</span>}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'Links' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="border border-slate-100 bg-white shadow-sm p-6 rounded-xl text-center">
                      <div className="w-12 h-12 bg-teal-50 text-teal-600 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Link className="w-6 h-6" />
                      </div>
                      <div className="text-3xl font-black text-slate-800">{data.links.total}</div>
                      <div className="text-sm font-medium text-slate-500 mt-1">Total Links</div>
                    </div>
                    <div className="border border-slate-100 bg-white shadow-sm p-6 rounded-xl text-center">
                      <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
                        <ArrowRight className="w-6 h-6 rotate-90" />
                      </div>
                      <div className="text-3xl font-black text-slate-800">{data.links.internal}</div>
                      <div className="text-sm font-medium text-slate-500 mt-1">Internal Links</div>
                    </div>
                    <div className="border border-slate-100 bg-white shadow-sm p-6 rounded-xl text-center">
                      <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Globe className="w-6 h-6" />
                      </div>
                      <div className="text-3xl font-black text-slate-800">{data.links.external}</div>
                      <div className="text-sm font-medium text-slate-500 mt-1">External Links</div>
                    </div>
                  </div>
                )}

                {activeTab === 'Images' && (
                  <div className="flex flex-col gap-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="border border-slate-100 bg-white shadow-sm p-6 rounded-xl flex items-center gap-4">
                        <div className="w-12 h-12 bg-teal-50 text-teal-600 rounded-full flex items-center justify-center shrink-0">
                          <ImageIcon className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-2xl font-black text-slate-800">{data.images.total}</div>
                          <div className="text-sm font-medium text-slate-500">Total Images</div>
                        </div>
                      </div>
                      <div className={`border border-slate-100 shadow-sm p-6 rounded-xl flex items-center gap-4 ${data.images.missingAlt > 0 ? 'bg-red-50' : 'bg-white'}`}>
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${data.images.missingAlt > 0 ? 'bg-red-100 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>
                          {data.images.missingAlt > 0 ? <Target className="w-6 h-6" /> : <Save className="w-6 h-6" />}
                        </div>
                        <div>
                          <div className="text-2xl font-black text-slate-800">{data.images.missingAlt}</div>
                          <div className="text-sm font-medium text-slate-500">Missing Alt Tags</div>
                        </div>
                      </div>
                    </div>
                    {data.images.missingAlt > 0 && (
                      <div className="text-sm text-red-600 bg-red-50 p-4 rounded-lg border border-red-100">
                        <strong>Warning:</strong> Found {data.images.missingAlt} images missing "alt" attributes. This negatively impacts accessibility and image SEO.
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'Schema' && (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="p-1.5 bg-teal-50 text-teal-600 rounded-md"><Code className="w-4 h-4" /></div>
                      <h3 className="font-bold text-slate-800">Structured Data (JSON-LD)</h3>
                    </div>
                    {data.schema.length === 0 ? (
                      <p className="text-slate-500 text-sm p-4 bg-slate-50 rounded-lg border border-slate-100">No JSON-LD structured data found on this page.</p>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {data.schema.map((schemaObj, idx) => (
                          <div key={idx} className="bg-slate-900 rounded-xl p-4 overflow-x-auto custom-scrollbar">
                            <pre className="text-xs text-emerald-400 font-mono">
                              {JSON.stringify(schemaObj, null, 2)}
                            </pre>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'Social' && (
                  <div className="flex flex-col gap-6">
                    <div className="border border-slate-100 bg-white shadow-sm p-5 rounded-xl">
                      <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div> OpenGraph Tags
                      </h3>
                      {Object.keys(data.social.og).length === 0 ? (
                        <p className="text-sm text-slate-500 italic">No OpenGraph tags found.</p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {Object.entries(data.social.og).map(([key, value]) => (
                            <div key={key} className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{key}</div>
                              <div className="text-sm text-slate-800 break-words">{value}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    <div className="border border-slate-100 bg-white shadow-sm p-5 rounded-xl">
                      <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-sky-400"></div> Twitter Cards
                      </h3>
                      {Object.keys(data.social.twitter).length === 0 ? (
                        <p className="text-sm text-slate-500 italic">No Twitter card tags found.</p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {Object.entries(data.social.twitter).map(([key, value]) => (
                            <div key={key} className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{key}</div>
                              <div className="text-sm text-slate-800 break-words">{value}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'Advanced' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="border border-slate-100 bg-white shadow-sm p-5 rounded-xl">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">HTML Lang</div>
                      <div className="text-lg font-medium text-slate-800">{data.advanced.lang}</div>
                    </div>
                    <div className="border border-slate-100 bg-white shadow-sm p-5 rounded-xl">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Charset</div>
                      <div className="text-lg font-medium text-slate-800">{data.advanced.charset}</div>
                    </div>
                    <div className="border border-slate-100 bg-white shadow-sm p-5 rounded-xl sm:col-span-2">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Viewport</div>
                      <div className="text-sm font-medium text-slate-800 font-mono bg-slate-50 p-3 rounded-md border border-slate-100 break-all">{data.advanced.viewport}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              {user && (
                <div className="bg-slate-50 p-4 border-t border-slate-200 flex justify-end">
                  <button
                    onClick={saveReport}
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
                  >
                    <Save className="w-4 h-4" />
                    Save Report to History
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar History */}
        {user && showHistory && (
          <div className="w-full md:w-80 flex flex-col bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden h-[fit-content]">
            <div className="p-4 border-b border-slate-200 bg-slate-50">
              <h3 className="font-bold text-slate-800">Saved Reports</h3>
            </div>
            <div className="overflow-y-auto max-h-[600px] p-2 flex flex-col gap-2">
              {savedReports.length === 0 ? (
                <p className="text-sm text-slate-500 p-4 text-center">No reports saved yet.</p>
              ) : (
                savedReports.map(report => (
                  <div key={report.id} className="group p-3 hover:bg-slate-50 border border-transparent hover:border-slate-200 rounded-lg transition relative">
                    <button onClick={() => loadReport(report)} className="flex flex-col text-left w-full pr-8">
                      <span className="font-medium text-slate-800 text-sm truncate w-full block">{report.title}</span>
                      <span className="text-xs text-slate-500 truncate w-full block">{report.url}</span>
                      <span className="text-xs text-slate-400 mt-1">{new Date(report.createdAt).toLocaleDateString()}</span>
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); deleteReport(report.id!); }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md opacity-0 group-hover:opacity-100 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.2);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.3);
        }
      `}</style>
    </div>
  );
}

