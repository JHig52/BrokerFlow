export default function SettingsLoading() {
  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-white border-b border-gray-100 px-5 pt-8 pb-5 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto">
          <div className="h-3 w-20 bg-gray-100 rounded animate-pulse mb-2" />
          <div className="h-7 w-24 bg-gray-100 rounded animate-pulse" />
        </div>
      </div>
      <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse">
            <div className="h-3 w-20 bg-gray-100 rounded mb-4" />
            <div className="space-y-3">
              {[...Array(2)].map((_, j) => (
                <div key={j} className="h-4 bg-gray-100 rounded w-3/4" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
