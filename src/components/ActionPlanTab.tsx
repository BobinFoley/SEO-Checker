import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Lock,
} from 'lucide-react';
import type { IssueSeverity, ScoreBreakdown } from '../types/seo';

interface ActionPlanTabProps {
  user: User | null;
  breakdown: ScoreBreakdown;
  onLogin: () => void;
}

export function ActionPlanTab({ user, breakdown, onLogin }: ActionPlanTabProps) {
  const [filter, setFilter] = useState<'all' | IssueSeverity>('all');
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const actionableItems = breakdown.actions.filter((a) => a.severity !== 'passed');
  const potentialGain = actionableItems.reduce((sum, item) => sum + item.impactPoints, 0);

  if (!user) {
    return (
      <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
        <div className="p-8 sm:p-10 text-center max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto mb-5">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="font-display text-2xl font-bold text-slate-900 [text-wrap:balance]">
            Unlock your step-by-step SEO prescription
          </h3>
          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
            We found{' '}
            <span className="font-mono font-semibold text-red-700 tabular-nums">
              {breakdown.criticalCount} critical issue{breakdown.criticalCount === 1 ? '' : 's'}
            </span>{' '}
            and{' '}
            <span className="font-mono font-semibold text-amber-700 tabular-nums">
              {breakdown.warningCount} warning{breakdown.warningCount === 1 ? '' : 's'}
            </span>{' '}
            worth up to{' '}
            <span className="font-mono font-semibold text-teal-700 tabular-nums">
              +{potentialGain} points
            </span>
            . Sign in with Google to unlock full remediation instructions, interactive tracking, and
            copy-ready HTML fixes.
          </p>

          <div className="mt-6">
            <button
              type="button"
              onClick={onLogin}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
            >
              Sign in with Google to Unlock
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {actionableItems.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50/60 px-6 py-5">
            <div className="text-xs font-medium text-slate-500 mb-3">
              Preview of prioritized fixes waiting in your plan
            </div>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white overflow-hidden">
              {actionableItems.slice(0, 3).map((item) => (
                <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {item.severity === 'critical' ? (
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{item.title}</div>
                      <div className="text-xs text-slate-400 select-none blur-[3px]">
                        Exact remediation instructions and ready-to-paste HTML fix snippet
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums shrink-0">
                    +{item.impactPoints} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const toggleItem = (id: string) => {
    setCompletedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  const gainedPoints = actionableItems
    .filter((a) => completedIds[a.id])
    .reduce((sum, a) => sum + a.impactPoints, 0);
  const projectedScore = Math.min(100, breakdown.total + gainedPoints);

  const visibleActions =
    filter === 'all'
      ? breakdown.actions
      : breakdown.actions.filter((a) => a.severity === filter);

  return (
    <div className="space-y-6">
      {/* Plan Summary Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            Prioritized SEO Action Plan
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Check off fixes as you ship them to simulate your score lift.{' '}
            <span className="font-mono tabular-nums text-slate-900 font-medium">
              Current {breakdown.total} → Projected {projectedScore}/100
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(
            [
              { id: 'all', label: `All (${breakdown.actions.length})` },
              { id: 'critical', label: `Critical (${breakdown.criticalCount})` },
              { id: 'warning', label: `Warnings (${breakdown.warningCount})` },
              { id: 'passed', label: `Passed (${breakdown.passedCount})` },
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
      </div>

      {/* Checklist */}
      <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200 bg-white">
        {visibleActions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No items match this filter.
          </div>
        ) : (
          visibleActions.map((item) => {
            const isChecked = Boolean(completedIds[item.id]);
            const isPassed = item.severity === 'passed';

            return (
              <div
                key={item.id}
                className={`p-5 transition-colors ${
                  isChecked ? 'bg-slate-50/70' : 'hover:bg-slate-50/40'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  {isPassed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      aria-label={`Mark "${item.title}" as complete`}
                      className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isChecked
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'border-slate-300 bg-white hover:border-teal-600'
                      }`}
                    >
                      {isChecked && <Check className="w-3.5 h-3.5" />}
                    </button>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4
                          className={`text-sm font-semibold ${
                            isChecked ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {item.title}
                        </h4>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs text-slate-500">{item.category}</span>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {item.severity === 'critical' && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Critical
                          </span>
                        )}
                        {item.severity === 'warning' && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Warning
                          </span>
                        )}
                        {item.impactPoints > 0 && (
                          <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums">
                            +{item.impactPoints} pts
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{item.summary}</p>
                    {!isPassed && (
                      <p className="mt-1.5 text-sm text-slate-800 leading-relaxed">
                        <span className="font-medium text-slate-900">Fix: </span>
                        {item.howToFix}
                      </p>
                    )}

                    {item.codeSnippet && !isPassed && (
                      <div className="mt-3 rounded-lg bg-slate-950 text-slate-100 overflow-hidden">
                        <div className="px-3.5 py-2 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
                          <span className="font-mono">Suggested HTML</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(item.id, item.codeSnippet!)}
                            className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
                          >
                            {copiedId === item.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Copy snippet
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="p-3.5 text-xs font-mono text-teal-300 overflow-x-auto subtle-scrollbar leading-relaxed">
                          <code>{item.codeSnippet}</code>
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
