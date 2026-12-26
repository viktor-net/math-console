// Один экземпляр на выгрузку. Несколько списков делят общий лимит.
// На каждый список создаём не более limit обработчиков.
export function createReportQueue(limit = 6) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('Лимит должен быть положительным целым числом.');
  const waiting = new Set<() => void>();
  let active = 0;
  function waitForSlot(signal: AbortSignal) {
    return new Promise<void>((resolve, reject) => {
      function resume() {
        signal.removeEventListener('abort', stop);
        waiting.delete(resume);
        resolve();
      }
      function stop() {
        waiting.delete(resume);
        reject(signal.reason);
      }
      waiting.add(resume);
      signal.addEventListener('abort', stop, { once: true });
    });
  }
  return async function readAll<T, R>(items: readonly T[], signal: AbortSignal, read: (item: T) => Promise<R>) {
    const results = new Array<R>(items.length);
    let next = 0;
    let failed = false;
    async function run() {
      while (!failed && next < items.length) {
        signal.throwIfAborted();
        const index = next++;
        if (active < limit) active++;
        else await waitForSlot(signal);
        try {
          signal.throwIfAborted();
          if (failed) return;
          results[index] = await read(items[index]);
        } catch (reason) {
          failed = true;
          throw reason;
        } finally {
          const resume = waiting.values().next().value;
          if (resume) resume();
          else active--;
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
    signal.throwIfAborted();
    return results;
  };
}
