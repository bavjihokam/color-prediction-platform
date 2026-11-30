export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-white/[0.06]" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/[0.05]" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-white/[0.05]" />
      <div className="h-40 animate-pulse rounded-2xl bg-white/[0.05]" />
    </div>
  );
}
