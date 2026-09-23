/**
 * Loading skeleton for /directory/[id] — listing detail.
 * Shown while the server component fetches the listing.
 */
export default function ListingLoading() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 py-12 sm:px-6 sm:py-16" aria-busy="true" aria-label="Loading listing">
      <div className="h-4 w-32 rounded bg-line" />
      <div className="mt-4 h-10 w-2/3 rounded bg-line" />
      <div className="mt-3 h-5 w-1/3 rounded bg-line" />
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 rounded-ap border border-line bg-card p-8 shadow-ap">
          <div className="h-6 w-40 rounded bg-line" />
          <div className="mt-4 space-y-3">
            <div className="h-4 w-full rounded bg-line" />
            <div className="h-4 w-11/12 rounded bg-line" />
            <div className="h-4 w-4/5 rounded bg-line" />
          </div>
        </div>
        <div className="rounded-ap border border-line bg-card p-8 shadow-ap">
          <div className="h-6 w-32 rounded bg-line" />
          <div className="mt-4 space-y-3">
            <div className="h-4 w-full rounded bg-line" />
            <div className="h-4 w-3/4 rounded bg-line" />
          </div>
        </div>
      </div>
    </div>
  );
}
