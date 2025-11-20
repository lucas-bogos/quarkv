/**
 * QuarkV Stringifier
 * Converts JavaScript objects to minified QuarkV format
 */

import type { QuarkVObject } from "./types";

// Reserved characters that need escaping: : | , ; \
const RESERVED_CHARS = /[:|,;\\]/g;

/**
 * QuarkV Stringifier
 * Always outputs minified (no whitespace)
 */
export class QuarkVStringifier {
	/**
	 * Stringifies a JavaScript value to QuarkV format
	 */
	stringify(value: unknown): string {
		if (value === null || value === undefined) {
			return "";
		}

		if (typeof value !== "object") {
			return this.stringifyPrimitive(value);
		}

		if (Array.isArray(value)) {
			return this.stringifyArrayOrUniform(value);
		}

		return this.stringifyObject(value as Record<string, unknown>);
	}

	/**
	 * Stringifies an object: key:value|key:value
	 */
	private stringifyObject(obj: Record<string, unknown>): string {
		const parts: string[] = [];

		for (const key in obj) {
			if (Object.prototype.hasOwnProperty.call(obj, key)) {
				const value = obj[key];
				const keyStr = this.escapeKey(key);

				// Handle arrays with special syntax
				if (Array.isArray(value)) {
					parts.push(this.stringifyKeyWithArray(keyStr, value));
				} else if (typeof value === "object" && value !== null) {
					// Nested object
					const nested = this.stringifyObject(value as Record<string, unknown>);
					parts.push(`${keyStr}:{${nested}}`);
				} else {
					// Primitive value
					parts.push(`${keyStr}:${this.stringifyPrimitive(value)}`);
				}
			}
		}

		return parts.join("|");
	}

	/**
	 * Stringifies array with detection of uniform structure
	 */
	private stringifyKeyWithArray(key: string, arr: unknown[]): string {
		if (arr.length === 0) {
			return `${key}[0]:`;
		}

		// Check if uniform array (all objects with same keys)
		const uniformFields = this.detectUniformArray(arr);

		if (uniformFields) {
			return this.stringifyUniformArray(key, arr as QuarkVObject[], uniformFields);
		}

		// Simple array
		return this.stringifySimpleArray(key, arr);
	}

	/**
	 * Detects if array is uniform (all objects with same keys in same order)
	 */
	private detectUniformArray(arr: unknown[]): string[] | null {
		if (arr.length === 0) {
			return null;
		}

		const first = arr[0];
		if (typeof first !== "object" || first === null || Array.isArray(first)) {
			return null;
		}

		const firstKeys = Object.keys(first);
		if (firstKeys.length === 0) {
			return null;
		}

		// Check all other objects have same keys in same order
		for (let i = 1; i < arr.length; i++) {
			const item = arr[i];
			if (typeof item !== "object" || item === null || Array.isArray(item)) {
				return null;
			}

			const keys = Object.keys(item);
			if (keys.length !== firstKeys.length) {
				return null;
			}

			for (let j = 0; j < keys.length; j++) {
				if (keys[j] !== firstKeys[j]) {
					return null;
				}
			}
		}

		return firstKeys;
	}

	/**
	 * Stringifies uniform array: key[n]{field1,field2}:val1,val2;val3,val4
	 */
	private stringifyUniformArray(
		key: string,
		arr: QuarkVObject[],
		fields: string[]
	): string {
		const fieldList = fields.map((f) => this.escapeKey(f)).join(",");
		const rows: string[] = [];

		for (const obj of arr) {
			const values: string[] = [];
			for (const field of fields) {
				const value = obj[field];
				values.push(this.stringifyValue(value));
			}
			rows.push(values.join(","));
		}

		return `${key}[${arr.length}]{${fieldList}}:${rows.join(";")}`;
	}

	/**
	 * Stringifies simple array: key[n]:val1,val2,val3
	 */
	private stringifySimpleArray(key: string, arr: unknown[]): string {
		const values = arr.map((v) => this.stringifyValue(v));
		return `${key}[${arr.length}]:${values.join(",")}`;
	}

	/**
	 * Stringifies array without key (for nested arrays)
	 */
	private stringifyArrayOrUniform(arr: unknown[]): string {
		if (arr.length === 0) {
			return "";
		}

		const uniformFields = this.detectUniformArray(arr);
		if (uniformFields) {
			return this.stringifyUniformArray("", arr as QuarkVObject[], uniformFields);
		}

		return arr.map((v) => this.stringifyValue(v)).join(",");
	}

	/**
	 * Stringifies a single value
	 */
	private stringifyValue(value: unknown): string {
		if (value === null) {
			return "null";
		}

		if (value === undefined) {
			return "";
		}

		if (typeof value === "boolean") {
			return value ? "true" : "false";
		}

		if (typeof value === "number") {
			return String(value);
		}

		if (typeof value === "string") {
			return this.escapeValue(value);
		}

		if (typeof value === "object") {
			if (Array.isArray(value)) {
				// Nested array - wrap in braces if needed
				return `[${this.stringifyArrayOrUniform(value)}]`;
			}
			// Nested object
			return `{${this.stringifyObject(value as Record<string, unknown>)}}`;
		}

		return String(value);
	}

	/**
	 * Stringifies primitive value
	 */
	private stringifyPrimitive(value: unknown): string {
		if (value === null) {
			return "null";
		}

		if (typeof value === "boolean") {
			return value ? "true" : "false";
		}

		if (typeof value === "number") {
			return String(value);
		}

		if (typeof value === "string") {
			return this.escapeValue(value);
		}

		return String(value);
	}

	/**
	 * Escapes key if necessary
	 * Uses single quotes for keys with spaces or special characters
	 */
	private escapeKey(key: string): string {
		// Check if key needs quoting (has spaces, special chars, or doesn't match [a-zA-Z0-9_])
		const needsQuoting = /[^a-zA-Z0-9_]/.test(key);
		
		if (!needsQuoting) {
			return key;
		}
		
		// Escape single quotes inside the key
		const escaped = key.replace(/'/g, "\\'");
		return `'${escaped}'`;
	}

	/**
	 * Escapes value if necessary (reserved chars: : | , ; \)
	 * Uses single quotes for readability instead of backslash escapes
	 */
	private escapeValue(value: string): string {
		// Check if needs escaping (fast scan)
		if (!RESERVED_CHARS.test(value)) {
			return value;
		}

		// Reset regex
		RESERVED_CHARS.lastIndex = 0;

		// Use single quotes for better readability
		// Escape single quotes inside the value
		const escaped = value.replace(/'/g, "\\'");
		return `'${escaped}'`;
	}
}

/**
 * Standalone stringify function
 */
export function stringify(value: unknown): string {
	const stringifier = new QuarkVStringifier();
	return stringifier.stringify(value);
}
