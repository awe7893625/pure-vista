export default function AdminDashboardLoading() {
  return (
    <div>
      <div className="h-7 w-32 bg-white/10 rounded-lg animate-pulse mb-6" />

      {/* Stats skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-[#E8EDE6] p-5 animate-pulse">
            <div className="h-3 w-24 bg-[#E8EDE6] rounded mb-3" />
            <div className="h-7 w-16 bg-[#E8EDE6] rounded" />
          </div>
        ))}
      </div>

      {/* Table skeleton */}
      <div className="bg-white rounded-2xl border border-[#E8EDE6] animate-pulse">
        <div className="px-6 py-4 border-b border-[#E8EDE6]">
          <div className="h-5 w-24 bg-[#E8EDE6] rounded" />
        </div>
        <div className="p-6 space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex gap-4">
              <div className="h-4 w-24 bg-[#E8EDE6] rounded" />
              <div className="h-4 w-32 bg-[#E8EDE6] rounded" />
              <div className="h-4 w-20 bg-[#E8EDE6] rounded" />
              <div className="h-4 w-20 bg-[#E8EDE6] rounded" />
              <div className="h-4 w-16 bg-[#E8EDE6] rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
