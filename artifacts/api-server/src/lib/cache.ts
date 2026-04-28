type Entry<T> = { value: T; expiresAt: number };

class TTLCache<T> {
  private store = new Map<string, Entry<T>>();

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt < Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: T, ttlMs: number): void {
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  async wrap<R extends T>(
    key: string,
    ttlMs: number,
    loader: () => Promise<R>,
  ): Promise<R> {
    const cached = this.get(key);
    if (cached !== undefined) return cached as R;
    const value = await loader();
    this.set(key, value, ttlMs);
    return value;
  }
}

export const ethCache = new TTLCache<unknown>();
