/** Allows `max` calls per key in each window of `windowMs`. */
export function createRateLimiter({ max, windowMs }) {
  const windows = new Map();
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [key, w] of windows) if (w.resetAt <= now) windows.delete(key);
  }, windowMs);
  sweep.unref();

  return {
    allow(key) {
      const now = Date.now();
      let w = windows.get(key);
      if (!w || w.resetAt <= now) windows.set(key, (w = { count: 0, resetAt: now + windowMs }));
      return ++w.count <= max;
    },
    stop: () => clearInterval(sweep),
  };
}

/**
 * Runs `fn(key)` at once, then at most every `intervalMs` while calls keep
 * coming. The last call in a burst always leads to a run, so nothing is lost.
 */
export function createCoalescer(fn, intervalMs) {
  const pending = new Map(); // key -> { timer, dirty }

  function tick(key) {
    const entry = pending.get(key);
    if (!entry.dirty) return void pending.delete(key);
    entry.dirty = false;
    entry.timer = setTimeout(tick, intervalMs, key);
    fn(key);
  }

  return {
    request(key) {
      const entry = pending.get(key);
      if (entry) return void (entry.dirty = true);
      pending.set(key, { dirty: true });
      tick(key);
    },
    stop() {
      for (const { timer } of pending.values()) clearTimeout(timer);
      pending.clear();
    },
  };
}
