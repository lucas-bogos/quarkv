/**
 * QuarkV Tokenizer
 * Ultra-fast state machine with lookup tables and zero allocations
 */

import { QuarkVDepthError, QuarkVSyntaxError } from "./errors.js";

// ============================================================================
// Character Code Constants (for lookup table)
// ============================================================================

const CHAR_COLON = 58; // :
const CHAR_PIPE = 124; // |
const CHAR_COMMA = 44; // ,
const CHAR_SEMICOLON = 59; // ;
const CHAR_LBRACE = 123; // {
const CHAR_RBRACE = 125; // }
const CHAR_LBRACKET = 91; // [
const CHAR_RBRACKET = 93; // ]
const CHAR_BACKSLASH = 92; // \
const CHAR_QUOTE_SINGLE = 39; // '
const CHAR_QUOTE_DOUBLE = 34; // "
const CHAR_SPACE = 32; //
const CHAR_TAB = 9; // \t
const CHAR_NEWLINE = 10; // \n
const CHAR_RETURN = 13; // \r

// ============================================================================
// Token Types
// ============================================================================

export enum TokenType {
	KEY = 0,
	COLON = 1,
	PIPE = 2,
	COMMA = 3,
	SEMICOLON = 4,
	LBRACE = 5,
	RBRACE = 6,
	LBRACKET = 7,
	RBRACKET = 8,
	VALUE = 9,
	EOF = 10,
}

// ============================================================================
// Lookup Table (pre-computed for O(1) delimiter detection)
// ============================================================================

const DELIMITER_TABLE = new Uint8Array(128);
DELIMITER_TABLE[CHAR_COLON] = 1;
DELIMITER_TABLE[CHAR_PIPE] = 1;
DELIMITER_TABLE[CHAR_COMMA] = 1;
DELIMITER_TABLE[CHAR_SEMICOLON] = 1;
DELIMITER_TABLE[CHAR_LBRACE] = 1;
DELIMITER_TABLE[CHAR_RBRACE] = 1;
DELIMITER_TABLE[CHAR_LBRACKET] = 1;
DELIMITER_TABLE[CHAR_RBRACKET] = 1;
DELIMITER_TABLE[CHAR_BACKSLASH] = 1;

// ============================================================================
// Tokenizer Class
// ============================================================================

export interface TokenPosition {
	line: number;
	column: number;
	offset: number;
}

export class Tokenizer {
	public readonly input: string;
	private readonly length: number;
	private readonly maxDepth: number;

	private position = 0;
	private line = 1;
	private column = 1;
	private depth = 0;

	// Reusable buffer for building strings (zero allocation optimization)
	private readonly buffer: number[] = [];

	constructor(input: string, maxDepth = Number.POSITIVE_INFINITY) {
		this.input = input;
		this.length = input.length;
		this.maxDepth = maxDepth;
	}

	/**
	 * Returns current position info
	 */
	getPosition(): TokenPosition {
		return {
			line: this.line,
			column: this.column,
			offset: this.position,
		};
	}

	/**
	 * Returns current depth
	 */
	getDepth(): number {
		return this.depth;
	}

	/**
	 * Increments depth counter (called when entering nested structure)
	 */
	incrementDepth(): void {
		this.depth++;
		if (this.depth > this.maxDepth) {
			const context = QuarkVSyntaxError.createContext(this.input, this.position);
			throw new QuarkVDepthError(
				this.maxDepth,
				this.depth,
				this.line,
				this.column,
				context
			);
		}
	}

	/**
	 * Decrements depth counter (called when exiting nested structure)
	 */
	decrementDepth(): void {
		this.depth--;
	}

	/**
	 * Checks if at end of input
	 */
	isEOF(): boolean {
		return this.position >= this.length;
	}

	/**
	 * Peeks at current character without advancing
	 */
	peek(): number {
		return this.input.charCodeAt(this.position);
	}

	/**
	 * Peeks ahead by n characters
	 */
	peekAhead(n: number): number {
		return this.input.charCodeAt(this.position + n);
	}

	/**
	 * Advances position by 1 and updates line/column
	 */
	advance(): void {
		const code = this.input.charCodeAt(this.position);
		this.position++;

		if (code === CHAR_NEWLINE) {
			this.line++;
			this.column = 1;
		} else {
			this.column++;
		}
	}

	/**
	 * Skips whitespace (space, tab, newline, carriage return)
	 */
	skipWhitespace(): void {
		while (this.position < this.length) {
			const code = this.input.charCodeAt(this.position);
			if (
				code === CHAR_SPACE ||
				code === CHAR_TAB ||
				code === CHAR_NEWLINE ||
				code === CHAR_RETURN
			) {
				this.advance();
			} else {
				break;
			}
		}
	}

	/**
	 * Expects a specific character, throws if not found
	 */
	expect(expectedCode: number, expectedChar: string): void {
		const code = this.input.charCodeAt(this.position);
		if (code !== expectedCode) {
			const actual = String.fromCharCode(code);
			const context = QuarkVSyntaxError.createContext(this.input, this.position);
			throw new QuarkVSyntaxError(
				`Expected '${expectedChar}' but found '${actual}'`,
				this.line,
				this.column,
				context
			);
		}
		this.advance();
	}

	/**
	 * Consumes a specific character if present, returns true if consumed
	 */
	consume(code: number): boolean {
		if (this.input.charCodeAt(this.position) === code) {
			this.advance();
			return true;
		}
		return false;
	}

	/**
	 * Parses a key (alphanumeric + underscore, or quoted string)
	 * Fast path: no allocation, direct string slicing
	 * Supports both single and double quotes for keys with spaces
	 */
	parseKey(): string {
		this.skipWhitespace();
		
		// Check if key is quoted
		const firstChar = this.peek();
		if (firstChar === 39 || firstChar === 34) { // ' or "
			const quoteChar = firstChar;
			this.advance(); // consume opening quote
			
			let start = this.position;
			let result = "";
			
			while (this.position < this.length) {
				const code = this.input.charCodeAt(this.position);
				
				if (code === quoteChar) {
					// Found closing quote
					result += this.input.slice(start, this.position);
					this.position++;
					this.column++;
					return result;
				}
				
				if (code === 92) { // backslash
					// Add accumulated string
					result += this.input.slice(start, this.position);
					this.position++;
					this.column++;
					
					if (this.position >= this.length) {
						break;
					}
					
					// Add escaped character
					const escapedChar = this.input.charAt(this.position);
					result += escapedChar;
					this.position++;
					this.column++;
					
					// Update start for next segment
					start = this.position;
					continue;
				}
				
				this.position++;
				this.column++;
			}
			
			// Unterminated quoted key
			const context = QuarkVSyntaxError.createContext(this.input, this.position);
			throw new QuarkVSyntaxError(
				"Unterminated quoted key",
				this.line,
				this.column,
				context
			);
		}
		
		// Unquoted key: alphanumeric + underscore
		const start = this.position;

		while (this.position < this.length) {
			const code = this.input.charCodeAt(this.position);

			// Check if valid key character: [a-zA-Z0-9_]
			if (
				(code >= 48 && code <= 57) || // 0-9
				(code >= 65 && code <= 90) || // A-Z
				(code >= 97 && code <= 122) || // a-z
				code === 95 // _
			) {
				this.position++;
				this.column++;
			} else {
				break;
			}
		}

		if (start === this.position) {
			const context = QuarkVSyntaxError.createContext(this.input, this.position);
			throw new QuarkVSyntaxError(
				"Expected key (alphanumeric or underscore)",
				this.line,
				this.column,
				context
			);
		}

		return this.input.slice(start, this.position);
	}

	/**
	 * Parses array size declaration [n]
	 */
	parseArraySize(): number {
		this.expect(CHAR_LBRACKET, "[");
		const size = this.parseInteger();
		this.expect(CHAR_RBRACKET, "]");
		return size;
	}

	/**
	 * Parses an integer (fast manual parsing, ~5x faster than parseInt)
	 */
	parseInteger(): number {
		let value = 0;
		let hasDigits = false;

		while (this.position < this.length) {
			const code = this.input.charCodeAt(this.position);
			if (code >= 48 && code <= 57) {
				// 0-9
				value = value * 10 + (code - 48);
				this.position++;
				this.column++;
				hasDigits = true;
			} else {
				break;
			}
		}

		if (!hasDigits) {
			const context = QuarkVSyntaxError.createContext(this.input, this.position);
			throw new QuarkVSyntaxError("Expected integer", this.line, this.column, context);
		}

		return value;
	}

	/**
	 * Parses a value (primitive or start of nested structure)
	 * Returns [startPos, endPos] for zero-copy slicing
	 */
	parseValue(): [number, number] {
		this.skipWhitespace();
		const start = this.position;
		const code = this.input.charCodeAt(this.position);

		// Quoted string
		if (code === CHAR_QUOTE_SINGLE || code === CHAR_QUOTE_DOUBLE) {
			return this.parseQuotedString();
		}

		// Nested object
		if (code === CHAR_LBRACE) {
			// Return marker for nested object
			return [start, start];
		}

		// Unquoted value (scan until delimiter)
		return this.parseUnquotedValue();
	}

	/**
	 * Parses quoted string with escape support
	 */
	private parseQuotedString(): [number, number] {
		const quoteCode = this.input.charCodeAt(this.position);
		this.advance(); // Skip opening quote

		const start = this.position;
		this.buffer.length = 0;
		let hasEscapes = false;

		while (this.position < this.length) {
			const code = this.input.charCodeAt(this.position);

			if (code === CHAR_BACKSLASH) {
				// Escape sequence
				hasEscapes = true;
				this.advance();
				if (this.position >= this.length) {
					break;
				}
				const escaped = this.input.charCodeAt(this.position);
				this.buffer.push(escaped);
				this.advance();
			} else if (code === quoteCode) {
				// Closing quote
				const end = this.position;
				this.advance();

				// Return positions (parser will handle escape extraction)
				return [start, end];
			} else {
				if (hasEscapes) {
					this.buffer.push(code);
				}
				this.advance();
			}
		}

		const context = QuarkVSyntaxError.createContext(this.input, start - 1);
		throw new QuarkVSyntaxError(
			"Unterminated quoted string",
			this.line,
			this.column,
			context
		);
	}

	/**
	 * Parses unquoted value (scan until delimiter or end)
	 */
	private parseUnquotedValue(): [number, number] {
		const start = this.position;
		this.buffer.length = 0;
		let hasEscapes = false;

		while (this.position < this.length) {
			const code = this.input.charCodeAt(this.position);

			if (code === CHAR_BACKSLASH) {
				// Escape sequence
				hasEscapes = true;
				this.advance();
				if (this.position >= this.length) {
					break;
				}
				const escaped = this.input.charCodeAt(this.position);
				this.buffer.push(escaped);
				this.advance();
			} else if (code < 128 && DELIMITER_TABLE[code] === 1) {
				// Hit delimiter, stop
				break;
			} else if (code === CHAR_NEWLINE || code === CHAR_RETURN) {
				// Newline ends unquoted value
				break;
			} else {
				// Include character (including spaces and tabs)
				if (hasEscapes) {
					this.buffer.push(code);
				}
				this.advance();
			}
		}

		// Trim trailing whitespace from unquoted values
		let end = this.position;
		while (end > start) {
			const code = this.input.charCodeAt(end - 1);
			if (code === CHAR_SPACE || code === CHAR_TAB) {
				end--;
			} else {
				break;
			}
		}

		return [start, end];
	}

	/**
	 * Extracts string from input using position range
	 */
	extractString(start: number, end: number): string {
		return this.input.slice(start, end);
	}

	/**
	 * Creates error with current context
	 */
	createError(message: string): QuarkVSyntaxError {
		const context = QuarkVSyntaxError.createContext(this.input, this.position);
		return new QuarkVSyntaxError(message, this.line, this.column, context);
	}
}
