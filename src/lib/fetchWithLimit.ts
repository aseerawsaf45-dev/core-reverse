// ── Concurrency-limited async task runner ──────────────────────────
// Runs an array of async factory functions with a maximum concurrency cap.
// Reports progress via an optional callback.

export async function fetchWithLimit<T>(
  tasks: (() => Promise<T>)[],
  concurrency: number = 6,
  onProgress?: (completed: number, total: number) => void,
): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let nextIndex = 0;
  let completedCount = 0;

  async function runNext(): Promise<void> {
    while (nextIndex < tasks.length) {
      const index = nextIndex++;
      try {
        results[index] = await tasks[index]();
      } catch {
        // Individual task failures are silently skipped;
        // the caller decides what to do with undefined slots.
      }
      completedCount++;
      onProgress?.(completedCount, tasks.length);
    }
  }

  // Spawn `concurrency` number of workers
  const workers = Array.from(
    { length: Math.min(concurrency, tasks.length) },
    () => runNext(),
  );

  await Promise.all(workers);
  return results;
}
