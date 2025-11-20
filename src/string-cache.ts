/**
 * QuarkV String Interning Cache
 * Reduces memory usage for repeated keys in large datasets
 */

/**
 * String interning cache for keys
 * Only activated when options.interning is true
 */
export class StringCache {
	private readonly cache: Map<string, string>;

	constructor() {
		this.cache = new Map();
	}

	/**
	 * Interns a string (returns cached version if exists)
	 * @param str - String to intern
	 * @returns Interned string
	 */
	intern(str: string): string {
		const cached = this.cache.get(str);
		if (cached !== undefined) {
			return cached;
		}

		this.cache.set(str, str);
		return str;
	}

	/**
	 * Clears the cache
	 * Useful for long-running processes to prevent unbounded memory growth
	 */
	clear(): void {
		this.cache.clear();
	}

	/**
	 * Returns cache size (number of unique strings)
	 */
	size(): number {
		return this.cache.size;
	}
}
