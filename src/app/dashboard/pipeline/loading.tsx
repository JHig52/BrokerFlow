export default function PipelineLoading() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header skeleton */}
      <div className="bg-white border-b border-gray-100 px-4 pt-8 pb-3">
        <div className="h-4 w-20 bg-gray-100 rounded animate-pulse mb-2" />
        <div className="h-7 w-32 bg-gray-100 rounded animate-pulse mb-3" />
        <div className="flex gap-2 overflow-hidden">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-7 w-24 bg-gray-100 rounded-full animate-pulse shrink-0" />
          ))}
        </div>
      </div>

      {/* Columns skeleton */}
      <div className="flex gap-3 overflow-x-auto p-4 flex-1">
        {[...Array(5)].map((_, col) => (
          <div key={col} className="w-64 shrink-0 space-y-2">
            <div className="h-5 w-32 bg-gray-200 rounded animate-pulse mb-3" />
            {[...Array(col === 0 ? 3 : col === 1 ? 2 : 1)].map((_, card) => (
              <div key={card} className="bg-white rounded-2xl border border-gray-100 p-4 animate-pulse">
                <div className="h-3 w-3/4 bg-gray-100 rounded mb-2" />
                <div className="h-3 w-1/2 bg-gray-100 rounded mb-3" />
                <div className="h-2 w-1/3 bg-gray-100 rounded" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
