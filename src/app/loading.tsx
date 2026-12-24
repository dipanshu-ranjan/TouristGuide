export default function GlobalLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="h-10 w-72 rounded-xl bg-sand-200/80 dark:bg-forest-900 animate-pulse" />
      <div className="h-64 w-full rounded-3xl bg-sand-200/70 dark:bg-forest-900 animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-72 rounded-2xl bg-sand-200/70 dark:bg-forest-900 animate-pulse" />
        ))}
      </div>
    </div>
  );
}
