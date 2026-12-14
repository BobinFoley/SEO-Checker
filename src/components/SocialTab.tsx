import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Image as ImageIcon } from 'lucide-react';
import type { SeoData } from '../types/seo';
import { getHostname } from '../lib/seoScore';

interface SocialTabProps {
  data: SeoData;
}

export function SocialTab({ data }: SocialTabProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const previewImage = data.social.og.image || data.social.twitter.image || '';
  const previewTitle =
    data.social.og.title ||
    data.social.twitter.title ||
    (data.title !== 'Missing' ? data.title : getHostname(data.finalUrl));
  const previewDesc =
    data.social.og.description ||
    data.social.twitter.description ||
    (data.description !== 'Missing' ? data.description : 'No social description defined.');

  const coreChecklist = [
    { key: 'og:title', present: Boolean(data.social.og.title) },
    { key: 'og:description', present: Boolean(data.social.og.description) },
    { key: 'og:image', present: Boolean(data.social.og.image) },
    { key: 'twitter:card', present: Boolean(data.social.twitter.card) },
  ];

  const ogEntries = Object.entries(data.social.og);
  const twitterEntries = Object.entries(data.social.twitter);

  return (
    <div className="space-y-8">
      {/* Social Card Preview + Core Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
            Social Share Preview (LinkedIn / Slack / X)
          </div>
          <div className="p-5">
            <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50 max-w-lg">
              {previewImage && !imgFailed ? (
                <img
                  src={previewImage}
                  alt={previewTitle}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-52 object-cover bg-slate-100 border-b border-slate-200"
                />
              ) : (
                <div className="w-full h-44 bg-slate-100 border-b border-slate-200 flex flex-col items-center justify-center text-slate-400 gap-2">
                  <ImageIcon className="w-6 h-6" />
                  <span className="text-xs text-slate-500">
                    {previewImage ? 'Social image blocked hotlinking or failed to load' : 'No og:image set'}
                  </span>
                </div>
              )}
              <div className="p-4 bg-white">
                <div className="text-xs font-mono text-slate-500 uppercase">
                  {getHostname(data.finalUrl)}
                </div>
                <div className="mt-1 font-display text-sm font-bold text-slate-900 line-clamp-2">
                  {previewTitle}
                </div>
                <p className="mt-1 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {previewDesc}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
            Required Share Tags
          </div>
          <div className="divide-y divide-slate-100">
            {coreChecklist.map((item) => (
              <div key={item.key} className="px-4 py-3 flex items-center justify-between text-sm">
                <span className="font-mono text-xs text-slate-800">{item.key}</span>
                {item.present ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Present
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Missing
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tag Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900">OpenGraph Tags</h3>
            <span className="font-mono text-xs text-slate-500 tabular-nums">{ogEntries.length}</span>
          </div>
          {ogEntries.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No OpenGraph metadata found.</p>
          ) : (
            <dl className="divide-y divide-slate-100">
              {ogEntries.map(([key, val]) => (
                <div key={key} className="px-5 py-3">
                  <dt className="font-mono text-xs text-slate-500">og:{key}</dt>
                  <dd className="mt-0.5 text-sm text-slate-900 break-all">{val}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        <section className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900">Twitter Card Tags</h3>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {twitterEntries.length}
            </span>
          </div>
          {twitterEntries.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No Twitter Card metadata found.</p>
          ) : (
            <dl className="divide-y divide-slate-100">
              {twitterEntries.map(([key, val]) => (
                <div key={key} className="px-5 py-3">
                  <dt className="font-mono text-xs text-slate-500">twitter:{key}</dt>
                  <dd className="mt-0.5 text-sm text-slate-900 break-all">{val}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      </div>
    </div>
  );
}
