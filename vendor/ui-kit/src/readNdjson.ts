import { yieldToBrowser } from './yieldToBrowser.ts';

// Декодируем даже уже буферизованный ответ по частям. Граница может пройти
// как внутри записи, так и внутри одного символа UTF-8.
const blockSize = 64 * 1024;

export async function readNdjson<T, R>(stream: ReadableStream<Uint8Array>, signal: AbortSignal,
  convert: (item: T) => R, onProgress?: (count: number) => void): Promise<R[]> {
  const reader = stream.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const rows: R[] = [];
  let pending = '';
  let deadline = performance.now() + 16;
  let nextUpdate = 0;
  let reported = 0;
  function append(line: string) {
    if (!line.trim()) return;
    rows.push(convert(JSON.parse(line) as T));
    signal.throwIfAborted();
  }
  function cancel() {
    void reader.cancel(signal.reason).catch(() => {});
  }
  signal.addEventListener('abort', cancel, { once: true });
  try {
    signal.throwIfAborted();
    for (;;) {
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      for (let offset = 0; offset < value.length; offset += blockSize) {
        const text = decoder.decode(value.subarray(offset, offset + blockSize), { stream: true });
        let start = 0;
        for (let end = text.indexOf('\n'); end >= 0; end = text.indexOf('\n', start)) {
          append(pending + text.slice(start, end));
          pending = '';
          start = end + 1;
        }
        pending += text.slice(start);
        const now = performance.now();
        if (now < deadline) continue;
        if (onProgress && rows.length !== reported && now >= nextUpdate) {
          reported = rows.length;
          onProgress(reported);
          nextUpdate = now + 80;
        }
        await yieldToBrowser();
        signal.throwIfAborted();
        deadline = performance.now() + 16;
      }
    }
    append(pending + decoder.decode());
    if (rows.length !== reported) onProgress?.(rows.length);
    signal.throwIfAborted();
    return rows;
  } finally {
    signal.removeEventListener('abort', cancel);
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
