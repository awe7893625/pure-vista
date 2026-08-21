export default function CleanersLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {/* Header skeleton */}
      <div className="mb-8">
        <div className="h-8 w-40 bg-[#E8EDE6] rounded-lg animate-pulse mb-2" />
        <div className="h-4 w-56 bg-[#E8EDE6] rounded animate-pulse" />
      </div>

      {/* Search bar skeleton */}
      <div className="bg-white rounded-2xl border border-[#E8EDE6] p-5 mb-6 animate-pulse">
        <div className="h-4 w-64 bg-[#E8EDE6] rounded mb-3" />
        <div className="flex gap-3">
          <div className="flex-1 h-9 bg-[#E8EDE6] rounded-xl" />
          <div className="flex-1 h-9 bg-[#E8EDE6] rounded-xl" />
          <div className="w-32 h-9 bg-[#E8EDE6] rounded-xl" />
        </div>
      </div>

      {/* Category pills skeleton */}
      <div className="flex flex-wrap gap-2 mb-8">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-8 w-20 bg-[#E8EDE6] rounded-full animate-pulse" />
        ))}
      </div>

      {/* Card grid skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-[#E8EDE6] p-6 animate-pulse">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 rounded-full bg-[#E8EDE6] flex-shrink-0" />
              <div className="flex-1">
                <div className="h-4 w-28 bg-[#E8EDE6] rounded mb-2" />
                <div className="h-3 w-20 bg-[#E8EDE6] rounded" />
              </div>
            </div>
            <div className="flex gap-1.5 mb-3">
              <div className="h-5 w-16 bg-[#E8EDE6] rounded-full" />
              <div className="h-5 w-20 bg-[#E8EDE6] rounded-full" />
            </div>
            <div className="h-3 w-full bg-[#E8EDE6] rounded mb-2" />
            <div className="h-3 w-3/4 bg-[#E8EDE6] rounded mb-4" />
            <div className="flex items-center justify-between">
              <div className="h-4 w-16 bg-[#E8EDE6] rounded" />
              <div className="h-4 w-24 bg-[#E8EDE6] rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
