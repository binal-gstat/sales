export default function SkeletonLoader() {
  return (
    <div className="animate-count-up">
      {/* Stat cards skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="skeleton h-28 rounded-xl" />
        ))}
      </div>

      {/* Teams skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[...Array(2)].map((_, t) => (
          <div key={t}>
            <div className="skeleton h-12 w-48 rounded-xl mb-4" />
            <div className="skeleton h-80 rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
