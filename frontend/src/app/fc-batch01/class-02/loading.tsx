// src/app/fc-batch01/class-02/loading.tsx

export default function Loading() {
  return (
    <div className="flex h-dvh w-full items-center justify-center bg-surface-muted">
      <div className="flex flex-col items-center gap-4">
        <span
          aria-hidden
          className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-accent"
        />
        <p className="text-xs uppercase tracking-[0.18em] text-foreground-subtle">
          Loading Session 02
        </p>
      </div>
    </div>
  );
}
