export default function ProviderBookingsLoading() {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="h-7 w-28 bg-[#E8EDE6] rounded-lg animate-pulse" />
      </div>
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-[#E8EDE6] p-6 animate-pulse">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <div className="h-5 w-40 bg-[#E8EDE6] rounded mb-2" />
                <div className="h-3 w-32 bg-[#E8EDE6] rounded" />
              </div>
              <div className="h-5 w-16 bg-[#E8EDE6] rounded-full" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              {Array.from({ length: 4 }).map((_, j) => (
                <div key={j}>
                  <div className="h-3 w-8 bg-[#E8EDE6] rounded mb-1" />
                  <div className="h-4 w-20 bg-[#E8EDE6] rounded" />
                </div>
              ))}
            </div>
            <div className="h-3 w-full bg-[#E8EDE6] rounded" />
          </div>
        ))}
      </div>
    </div>
  )
}
