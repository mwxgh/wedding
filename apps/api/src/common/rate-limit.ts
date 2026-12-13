/**
 * Fixed-window counter per key (e.g. client IP), kept in memory.
 * shortcut: per process and reset on restart; fine for our single api
 * instance, use Redis if the api ever runs as several instances.
 */
export class RateLimiter {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** Counts one attempt; false once the key went over the limit this window. */
  hit(key: string, now = Date.now()): boolean {
    const entry = this.hits.get(key);
    if (!entry || entry.resetAt <= now) {
      // drop expired keys now and then so the map cannot grow forever
      if (this.hits.size > 10_000) {
        for (const [k, e] of this.hits)
          if (e.resetAt <= now) this.hits.delete(k);
      }
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }
    entry.count += 1;
    return entry.count <= this.limit;
  }
}
