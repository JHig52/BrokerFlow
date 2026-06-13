export default function InventoryLoading() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100 sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 pt-8 pb-3">
          <div className="flex items-end justify-between mb-4">
            <div>
              <div className="h-3 w-20 bg-gray-100 rounded animate-pulse mb-2" />
              <div className="h-7 w-28 bg-gray-100 rounded animate-pulse" />
            </div>
            <div className="h-10 w-24 bg-gray-100 rounded-xl animate-pulse" />
          </div>
          <div className="h-10 bg-gray-100 rounded-xl animate-pulse mb-3" />
          <div className="flex gap-2 overflow-hidden">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-7 w-20 bg-gray-100 rounded-full animate-pulse shrink-0" />
            ))}
          </div>
        </div>
      </div>
      <div className="max-w-3xl mx-auto px-4 py-4 space-y-2.5">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-gray-100 p-4 animate-pulse">
            <div className="h-3 w-24 bg-gray-100 rounded mb-1.5" />
            <div className="h-4 w-48 bg-gray-100 rounded mb-2" />
            <div className="flex gap-3">
              <div className="h-3 w-12 bg-gray-100 rounded" />
              <div className="h-3 w-16 bg-gray-100 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
