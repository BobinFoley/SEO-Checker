import type { ScoreBreakdown } from '../types/seo';

interface ScoreRingProps {
  breakdown: ScoreBreakdown;
  previousScore?: number | null;
}

export function ScoreRing({ breakdown, previousScore }: ScoreRingProps) {
  const { total, grade, label } = breakdown;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (total / 100) * circumference;

  const tone =
    total >= 80
      ? { stroke: 'text-emerald-600', track: 'text-emerald-100', text: 'text-emerald-700' }
      : total >= 55
      ? { stroke: 'text-amber-600', track: 'text-amber-100', text: 'text-amber-700' }
      : { stroke: 'text-red-600', track: 'text-red-100', text: 'text-red-700' };

  const delta = typeof previousScore === 'number' ? total - previousScore : null;

  return (
    <div className="flex items-center gap-6">
      <div className="relative w-32 h-32 shrink-0">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120" role="img" aria-label={`SEO Score ${total} out of 100`}>
          <circle
            className={tone.track}
            stroke="currentColor"
            strokeWidth="9"
            fill="transparent"
            r={radius}
            cx="60"
            cy="60"
          />
          <circle
            className={`${tone.stroke} transition-all duration-500 ease-out`}
            stroke="currentColor"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            fill="transparent"
            r={radius}
            cx="60"
            cy="60"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-mono text-3xl font-semibold tabular-nums leading-none ${tone.text}`}>
            {total}
          </span>
          <span className="mt-1 text-xs font-medium text-slate-500 font-mono">
            Grade {grade}
          </span>
        </div>
      </div>

      <div className="min-w-0">
        <div className="font-display text-lg font-bold text-slate-900">{label}</div>
        <div className="mt-1 text-sm text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-mono tabular-nums text-red-700 font-medium">
            {breakdown.criticalCount} critical
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono tabular-nums text-amber-700 font-medium">
            {breakdown.warningCount} warnings
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono tabular-nums text-emerald-700 font-medium">
            {breakdown.passedCount} passed
          </span>
        </div>
        {delta !== null && (
          <div className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
            vs. last saved audit:{' '}
            <span className={delta > 0 ? 'text-emerald-700 font-semibold' : delta < 0 ? 'text-red-700 font-semibold' : 'text-slate-700'}>
              {delta > 0 ? `+${delta}` : delta === 0 ? 'No change' : delta} pts
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
