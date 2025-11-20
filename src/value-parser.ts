/**
 * QuarkV Value Parser
 * Specialized parsers for each type with fast-path detection
 */

import type { QuarkVValue } from "./types";

// ============================================================================
// Fast Type Detection (by first character)
// ============================================================================

/**
 * Value Parser with monomorphic specialized methods
 * Each method is separate to enable V8 inline caching
 */
export class ValueParser {
	/**
	 * Parses a value from string, automatically detecting type
	 * Fast-path: check first character to route to specialized parser
	 */
	parseValue(str: string): QuarkVValue {
		if (str.length === 0) {
			return "";
		}

		const firstChar = str.charCodeAt(0);

		// Fast-path: digit or minus sign → number
		if ((firstChar >= 48 && firstChar <= 57) || firstChar === 45) {
			return this.parseNumber(str);
		}

		// Fast-path: 't' → true
		if (firstChar === 116 && str === "true") {
			return this.parseBoolean(str);
		}

		// Fast-path: 'f' → false
		if (firstChar === 102 && str === "false") {
			return this.parseBoolean(str);
		}

		// Fast-path: 'n' → null
		if (firstChar === 110 && str === "null") {
			return this.parseNull(str);
		}

		// Default: string
		return str;
	}

	/**
	 * Parses number with manual fast integer path
	 * ~5x faster than parseFloat for integers
	 */
	private parseNumber(str: string): number {
		let value = 0;
		let isNegative = false;
		let hasDecimal = false;
		let decimalPlaces = 0;
		let i = 0;

		// Check for negative
		if (str.charCodeAt(0) === 45) {
			// '-'
			isNegative = true;
			i = 1;
		}

		// Parse integer part
		for (; i < str.length; i++) {
			const code = str.charCodeAt(i);

			if (code === 46) {
				// '.'
				hasDecimal = true;
				i++;
				break;
			}

			if (code >= 48 && code <= 57) {
				// 0-9
				value = value * 10 + (code - 48);
			} else {
				// Invalid character, fallback to parseFloat
				return Number.parseFloat(str);
			}
		}

		// Parse decimal part if present
		if (hasDecimal) {
			for (; i < str.length; i++) {
				const code = str.charCodeAt(i);

				if (code >= 48 && code <= 57) {
					// 0-9
					value = value * 10 + (code - 48);
					decimalPlaces++;
				} else {
					// Invalid character, fallback to parseFloat
					return Number.parseFloat(str);
				}
			}

			value /= 10 ** decimalPlaces;
		}

		return isNegative ? -value : value;
	}

	/**
	 * Parses boolean (true or false)
	 * Monomorphic function for V8 optimization
	 */
	private parseBoolean(str: string): boolean {
		return str === "true";
	}

	/**
	 * Parses null
	 * Monomorphic function for V8 optimization
	 */
	private parseNull(_str: string): null {
		return null;
	}

	/**
	 * Extracts string from quoted value with escapes handled
	 */
	extractQuotedString(input: string, start: number, end: number): string {
		const str = input.slice(start, end);

		// Check if has escapes (contains backslash)
		if (str.includes("\\")) {
			return this.unescapeString(str);
		}

		return str;
	}

	/**
	 * Unescapes a string (handles \n, \t, \r, \:, \|, \,, \;, \\, \', \")
	 */
	private unescapeString(str: string): string {
		const buffer: number[] = [];
		let i = 0;

		while (i < str.length) {
			const code = str.charCodeAt(i);

			if (code === 92) {
				// backslash
				i++;
				if (i < str.length) {
					const escaped = str.charCodeAt(i);
					// Handle special escape sequences
					switch (escaped) {
						case 110: // 'n'
							buffer.push(10); // newline
							break;
						case 116: // 't'
							buffer.push(9); // tab
							break;
						case 114: // 'r'
							buffer.push(13); // carriage return
							break;
						default:
							// For other characters, just unescape (\:, \|, \\, etc.)
							buffer.push(escaped);
					}
				}
			} else {
				buffer.push(code);
			}

			i++;
		}

		return String.fromCharCode(...buffer);
	}
}
