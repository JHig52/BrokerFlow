export default function DealDetailLoading() {
  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 pt-8 pb-4 sticky top-0 z-10">
        <div className="h-4 w-10 bg-gray-100 rounded animate-pulse mb-3" />
        <div className="h-6 w-48 bg-gray-100 rounded animate-pulse mb-1.5" />
        <div className="h-4 w-32 bg-gray-100 rounded animate-pulse" />
      </div>

      <div className="max-w-2xl mx-auto px-4 py-4 space-y-3">
        {/* Stage card */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse">
          <div className="h-3 w-16 bg-gray-100 rounded mb-3" />
          <div className="flex gap-2 flex-wrap">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-8 w-24 bg-gray-100 rounded-xl" />
            ))}
          </div>
        </div>

        {/* Info card */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i}>
              <div className="h-2.5 w-20 bg-gray-100 rounded mb-1.5" />
              <div className="h-4 w-40 bg-gray-100 rounded" />
            </div>
          ))}
        </div>

        {/* Docs card */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse">
          <div className="h-3 w-28 bg-gray-100 rounded mb-4" />
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex gap-3 items-center">
                <div className="w-5 h-5 bg-gray-100 rounded" />
                <div className="h-3 flex-1 bg-gray-100 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
