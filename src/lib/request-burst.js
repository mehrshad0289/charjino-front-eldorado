const inflight = new Map();
const BURST_MS = 10000;

/** Dedupes the same key across generateMetadata + page when React cache() does not share. */
export function burstAsync(key, fn) {
  const existing = inflight.get(key);
  if (existing) return existing;
  const promise = Promise.resolve().then(fn);
  inflight.set(key, promise);
  promise.catch(() => {});
  promise.finally(() => {
    setTimeout(() => {
      if (inflight.get(key) === promise) inflight.delete(key);
    }, BURST_MS);
  });
  return promise;
}
