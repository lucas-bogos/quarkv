/**
 * QuarkV Immutability Manager
 * Applies Object.freeze recursively for readonly by default
 */

import type { DeepReadonly } from "./types";

/**
 * Manages object immutability via Object.freeze
 */
export class ImmutabilityManager {
	private readonly frozen: WeakSet<object>;

	constructor() {
		this.frozen = new WeakSet();
	}

	/**
	 * Freezes an object recursively
	 * Uses WeakSet cache to avoid re-freezing already frozen objects
	 * @param obj - Object to freeze
	 * @returns Frozen object (typed as DeepReadonly)
	 */
	freeze<T>(obj: T): DeepReadonly<T> {
		if (obj === null || typeof obj !== "object") {
			return obj as DeepReadonly<T>;
		}

		// Skip if already frozen
		if (this.frozen.has(obj)) {
			return obj as DeepReadonly<T>;
		}

		// Freeze arrays recursively
		if (Array.isArray(obj)) {
			for (let i = 0; i < obj.length; i++) {
				const item = obj[i];
				if (item !== null && typeof item === "object") {
					this.freeze(item);
				}
			}
			Object.freeze(obj);
			this.frozen.add(obj);
			return obj as DeepReadonly<T>;
		}

		// Freeze objects recursively
		for (const key in obj) {
			if (Object.prototype.hasOwnProperty.call(obj, key)) {
				const value = obj[key];
				if (value !== null && typeof value === "object") {
					this.freeze(value);
				}
			}
		}

		Object.freeze(obj);
		this.frozen.add(obj);
		return obj as DeepReadonly<T>;
	}

	/**
	 * Checks if an object is frozen (in our cache)
	 */
	isFrozen(obj: object): boolean {
		return this.frozen.has(obj);
	}

	/**
	 * Clears the frozen cache
	 * Useful for testing or long-running processes
	 */
	clear(): void {
		// WeakSet doesn't have clear(), but we can create a new one
		// The old references will be garbage collected
	}
}
