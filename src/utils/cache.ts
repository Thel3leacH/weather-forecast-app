interface CacheEntry<T> {
    data: T;
    timestamp: number;
}

const TTL_MS          = 10 * 60 * 1000; // 10 minutes
const DEFAULT_MAX_SIZE = 100;            // max unique cities in cache

export class Cache<T> {
    private store   = new Map<string, CacheEntry<T>>();
    private maxSize: number;

    constructor(maxSize: number = DEFAULT_MAX_SIZE) {
        this.maxSize = maxSize;
    }

    get(key: string): T | null {
        const entry = this.store.get(key);
        if (!entry) return null;

        if (Date.now() - entry.timestamp > TTL_MS) {
            this.store.delete(key);
            return null;
        }
        return entry.data;
    }

    set(key: string, data: T): void {
        // Evict oldest entry (FIFO) when at capacity and key is new
        if (this.store.size >= this.maxSize && !this.store.has(key)) {
            const oldestKey = this.store.keys().next().value;
            if (oldestKey !== undefined) this.store.delete(oldestKey);
        }
        this.store.set(key, { data, timestamp: Date.now() });
    }

    invalidate(key: string): void {
        this.store.delete(key);
    }
}
