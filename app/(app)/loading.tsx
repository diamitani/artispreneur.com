/**
 * Loading state for the console (app/*) — shown during segment navigation.
 */
export default function ConsoleLoading() {
  return (
    <div className="flex h-[calc(100dvh-3.5rem)] items-center justify-center" aria-busy="true" aria-label="Loading">
      <div className="flex flex-col items-center gap-4">
        <div className="size-10 animate-spin rounded-full border-2 border-line border-t-brand" />
        <p className="text-sm font-medium text-ink-soft">Loading your workspace…</p>
      </div>
    </div>
  );
}
