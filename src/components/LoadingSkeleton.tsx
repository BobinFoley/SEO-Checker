export function LoadingSkeleton() {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse" aria-busy="true" aria-label="Analyzing webpage">
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-4 w-56 bg-slate-200 rounded" />
          <div className="h-3 w-80 bg-slate-100 rounded" />
        </div>
        <div className="h-8 w-28 bg-slate-100 rounded-lg" />
      </div>
      <div className="px-6 py-3 border-b border-slate-200 flex gap-4 overflow-hidden">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-7 w-20 bg-slate-100 rounded-md shrink-0" />
        ))}
      </div>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 h-48 bg-slate-100 rounded-xl" />
          <div className="lg:col-span-8 h-48 bg-slate-100 rounded-xl" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 bg-slate-100 rounded-lg" />
          ))}
        </div>
        <div className="space-y-3">
          <div className="h-24 bg-slate-100 rounded-lg" />
          <div className="h-24 bg-slate-100 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
