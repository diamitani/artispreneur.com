/**
 * Loading skeleton for /services/[slug] — service detail.
 */
export default function ServiceLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-4 py-12 sm:px-6 sm:py-16" aria-busy="true" aria-label="Loading service">
      <div className="h-4 w-48 rounded bg-line" />
      <div className="mt-4 h-12 w-3/4 max-w-2xl rounded bg-line" />
      <div className="mt-4 h-6 w-full max-w-2xl rounded bg-line" />
      <div className="mt-8 flex gap-3">
        <div className="h-12 w-36 rounded-ap bg-line" />
        <div className="h-12 w-44 rounded-ap bg-line" />
      </div>
      <div className="mt-14 grid gap-10 md:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-ap border border-line bg-card p-8 shadow-ap">
            <div className="h-7 w-40 rounded bg-line" />
            <div className="mt-4 space-y-3">
              <div className="h-4 w-full rounded bg-line" />
              <div className="h-4 w-11/12 rounded bg-line" />
              <div className="h-4 w-4/5 rounded bg-line" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
