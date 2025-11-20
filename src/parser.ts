/**
 * QuarkV Parser
 * Main orchestrator combining Tokenizer and ValueParser
 */

import { ImmutabilityManager } from "./immutability.js";
import { StringCache } from "./string-cache.js";
import { Tokenizer } from "./tokenizer.js";
import type { DeepReadonly, ParseOptions, QuarkVObject, QuarkVValue, QuarkVSchema, QuarkVNestedSchema, InferSchema } from "./types";
import { ValueParser } from "./value-parser.js";
import { QuarkVValidationError } from "./errors.js";

/**
 * Main QuarkV Parser
 * Orchestrates tokenization, parsing, and optional features (interning, freezing)
 */
export class QuarkVParser {
	private readonly valueParser: ValueParser;
	private readonly stringCache?: StringCache;
	private readonly immutabilityManager?: ImmutabilityManager;
	private readonly mutable: boolean;

	constructor(options: ParseOptions = {}) {
		this.valueParser = new ValueParser();
		this.mutable = options.mutable ?? false;

		// Initialize optional features
		if (options.interning === true) {
			this.stringCache = new StringCache();
		}

		if (!this.mutable) {
			this.immutabilityManager = new ImmutabilityManager();
		}
	}

	/**
	 * Parses QuarkV string into JavaScript object
	 */
	parse(input: string, options: ParseOptions = {}): QuarkVValue {
		const tokenizer = new Tokenizer(input, options.maxDepth);
		const result = this.parseDocument(tokenizer);

		// Validate against schema if provided
		if (options.schema) {
			this.validateSchema(result, options.schema, "");
		}

		// Apply immutability if not mutable mode
		if (!this.mutable && this.immutabilityManager) {
			return this.immutabilityManager.freeze(result) as QuarkVValue;
		}

		return result;
	}

	/**
	 * Parses entire document (top-level object)
	 */
	private parseDocument(tokenizer: Tokenizer): QuarkVValue {
		tokenizer.skipWhitespace();

		if (tokenizer.isEOF()) {
			return {};
		}

		return this.parseObject(tokenizer);
	}

	/**
	 * Parses object: key:value|key:value|...
	 */
	private parseObject(tokenizer: Tokenizer): QuarkVObject {
		const obj: QuarkVObject = {};
		tokenizer.skipWhitespace();

		while (!tokenizer.isEOF()) {
			// Parse key
			const key = this.parseKeyWithInterning(tokenizer);

			tokenizer.skipWhitespace();

			// Check for array declaration [n] or uniform array {fields}
			const nextChar = tokenizer.peek();

			if (nextChar === 91) {
				// '[' - array declaration
				const size = tokenizer.parseArraySize();
				tokenizer.skipWhitespace();

				// Check if uniform array {fields}
				if (tokenizer.peek() === 123) {
					// '{'
					obj[key] = this.parseUniformArray(tokenizer, size);
				} else {
					// Simple array
					tokenizer.expect(58, ":");
					obj[key] = this.parseSimpleArray(tokenizer, size);
				}
			} else {
				// Regular key:value
				tokenizer.expect(58, ":");
				tokenizer.skipWhitespace();

				// Check if nested object
				if (tokenizer.peek() === 123) {
					// '{'
					tokenizer.incrementDepth();
					tokenizer.advance(); // consume '{'
					obj[key] = this.parseObject(tokenizer);
					tokenizer.expect(125, "}");
					tokenizer.decrementDepth();
				} else {
					const [start, end] = tokenizer.parseValue();
					let valueStr = tokenizer.extractString(start, end);
					
					// Check if value was quoted by looking at character before start
					// (parseQuotedString advances past opening quote, so start-1 is the quote)
					const charBeforeStart = start > 0 ? tokenizer.input.charCodeAt(start - 1) : 0;
					const wasQuoted = charBeforeStart === 39 || charBeforeStart === 34; // ' or "
					
					if (wasQuoted) {
						// Quoted string - treat as literal string, handle escapes
						obj[key] = this.valueParser.extractQuotedString(
							tokenizer.input,
							start,
							end
						);
					} else {
						// Unquoted - apply type detection
						valueStr = this.valueParser.extractQuotedString(
							tokenizer.input,
							start,
							end
						);
						obj[key] = this.valueParser.parseValue(valueStr);
					}
				}
			}

			tokenizer.skipWhitespace();

			// Check for separator '|' or end
			if (tokenizer.consume(124)) {
				// '|'
				tokenizer.skipWhitespace();
				continue;
			}

			// Check for closing brace (nested object end)
			if (tokenizer.peek() === 125) {
				// '}'
				break;
			}

			// Check if at EOF
			if (tokenizer.isEOF()) {
				break;
			}

			// No separator found, might be end of input or error
			break;
		}

		return obj;
	}

	/**
	 * Parses simple array: key[n]:val1,val2,...
	 */
	private parseSimpleArray(tokenizer: Tokenizer, size: number): QuarkVValue[] {
		const arr = new Array<QuarkVValue>(size);
		let index = 0;

		tokenizer.skipWhitespace();

		while (index < size && !tokenizer.isEOF()) {
			// Check for nested object
			if (tokenizer.peek() === 123) {
				// '{'
				tokenizer.incrementDepth();
				tokenizer.advance(); // consume '{'
				arr[index] = this.parseObject(tokenizer);
				tokenizer.expect(125, "}");
				tokenizer.decrementDepth();
			} else {
				const [start, end] = tokenizer.parseValue();
				
				// Check if value was quoted
				const charBeforeStart = start > 0 ? tokenizer.input.charCodeAt(start - 1) : 0;
				const wasQuoted = charBeforeStart === 39 || charBeforeStart === 34;
				
				if (wasQuoted) {
					arr[index] = this.valueParser.extractQuotedString(tokenizer.input, start, end);
				} else {
					const valueStr = this.valueParser.extractQuotedString(tokenizer.input, start, end);
					arr[index] = this.valueParser.parseValue(valueStr);
				}
			}

			index++;
			tokenizer.skipWhitespace();

			// Expect comma if not last element
			if (index < size) {
				if (tokenizer.consume(44)) {
					// ','
					tokenizer.skipWhitespace();
				} else {
					break;
				}
			}
		}

		return arr;
	}

	/**
	 * Parses uniform array: key[n]{field1,field2}:row1val1,row1val2;row2val1,row2val2;...
	 */
	private parseUniformArray(tokenizer: Tokenizer, size: number): QuarkVObject[] {
		const arr = new Array<QuarkVObject>(size);

		// Parse field list
		tokenizer.expect(123, "{");
		const fields = this.parseFieldList(tokenizer);
		tokenizer.expect(125, "}");
		tokenizer.expect(58, ":");

		tokenizer.skipWhitespace();

		// Parse rows
		for (let i = 0; i < size; i++) {
			const obj: QuarkVObject = {};

			// Parse values for each field
			for (let f = 0; f < fields.length; f++) {
				tokenizer.skipWhitespace();

				// Check for nested object
				if (tokenizer.peek() === 123) {
					// '{'
					tokenizer.incrementDepth();
					tokenizer.advance(); // consume '{'
					obj[fields[f] as string] = this.parseObject(tokenizer);
					tokenizer.expect(125, "}");
					tokenizer.decrementDepth();
				} else {
					const [start, end] = tokenizer.parseValue();
					
					// Check if value was quoted
					const charBeforeStart = start > 0 ? tokenizer.input.charCodeAt(start - 1) : 0;
					const wasQuoted = charBeforeStart === 39 || charBeforeStart === 34;
					
					if (wasQuoted) {
						obj[fields[f] as string] = this.valueParser.extractQuotedString(tokenizer.input, start, end);
					} else {
						const valueStr = this.valueParser.extractQuotedString(tokenizer.input, start, end);
						obj[fields[f] as string] = this.valueParser.parseValue(valueStr);
					}
				}

				tokenizer.skipWhitespace();

				// Expect comma if not last field
				if (f < fields.length - 1) {
					tokenizer.expect(44, ",");
				}
			}

			arr[i] = obj;

			// Expect semicolon if not last row
			if (i < size - 1) {
				tokenizer.expect(59, ";");
				tokenizer.skipWhitespace();
			}
		}

		return arr;
	}

	/**
	 * Parses field list: field1,field2,field3
	 */
	private parseFieldList(tokenizer: Tokenizer): string[] {
		const fields: string[] = [];
		tokenizer.skipWhitespace();

		while (!tokenizer.isEOF() && tokenizer.peek() !== 125) {
			// '}'
			const field = this.parseKeyWithInterning(tokenizer);
			fields.push(field);
			tokenizer.skipWhitespace();

			if (!tokenizer.consume(44)) {
				// ','
				break;
			}

			tokenizer.skipWhitespace();
		}

		return fields;
	}

	/**
	 * Parses key with optional string interning
	 */
	private parseKeyWithInterning(tokenizer: Tokenizer): string {
		const key = tokenizer.parseKey();

		if (this.stringCache) {
			return this.stringCache.intern(key);
		}

		return key;
	}

	/**
	 * Validates nested value against nested schema
	 */
	private validateNestedSchema(value: QuarkVValue, schema: QuarkVNestedSchema, path: string): void {
		// Type validation
		if (schema.type === "string" && typeof value !== "string") {
			throw new QuarkVValidationError(`Expected string at ${path || "root"}`, path, "string", typeof value);
		}
		if (schema.type === "number" && typeof value !== "number") {
			throw new QuarkVValidationError(`Expected number at ${path || "root"}`, path, "number", typeof value);
		}
		if (schema.type === "boolean" && typeof value !== "boolean") {
			throw new QuarkVValidationError(`Expected boolean at ${path || "root"}`, path, "boolean", typeof value);
		}
		if (schema.type === "null" && value !== null) {
			throw new QuarkVValidationError(`Expected null at ${path || "root"}`, path, "null", value);
		}

		// Array validation
		if (schema.type === "array") {
			if (!Array.isArray(value)) {
				throw new QuarkVValidationError(`Expected array at ${path || "root"}`, path, "array", typeof value);
			}
			if (schema.items) {
				for (let i = 0; i < value.length; i++) {
					const item = value[i];
					if (item !== undefined) {
						this.validateNestedSchema(item, schema.items, `${path}[${i}]`);
					}
				}
			}
		}

		// Object validation
		if (schema.type === "object") {
			if (typeof value !== "object" || value === null || Array.isArray(value)) {
				throw new QuarkVValidationError(`Expected object at ${path || "root"}`, path, "object", typeof value);
			}

			const obj = value as QuarkVObject;

			// Required fields
			if (schema.required) {
				for (const field of schema.required) {
					if (!(field in obj)) {
						throw new QuarkVValidationError(`Missing required field "${field}" at ${path || "root"}`, path, `object with field "${field}"`, obj);
					}
				}
			}

			// Property validation
			if (schema.properties) {
				for (const [key, propSchema] of Object.entries(schema.properties)) {
					if (key in obj) {
						const propValue = obj[key];
						if (propValue !== undefined) {
							const propPath = path ? `${path}.${key}` : key;
							this.validateNestedSchema(propValue, propSchema, propPath);
						}
					}
				}
			}
		}

		// String constraints
		if (typeof value === "string" && schema.type === "string") {
			if (schema.minLength !== undefined && value.length < schema.minLength) {
				throw new QuarkVValidationError(`String too short at ${path || "root"} (min: ${schema.minLength})`, path, `string with length >= ${schema.minLength}`, value);
			}
			if (schema.maxLength !== undefined && value.length > schema.maxLength) {
				throw new QuarkVValidationError(`String too long at ${path || "root"} (max: ${schema.maxLength})`, path, `string with length <= ${schema.maxLength}`, value);
			}
			if (schema.pattern && !schema.pattern.test(value)) {
				throw new QuarkVValidationError(`String does not match pattern at ${path || "root"}`, path, `string matching ${schema.pattern}`, value);
			}
		}

		// Number constraints
		if (typeof value === "number" && schema.type === "number") {
			if (schema.minimum !== undefined && value < schema.minimum) {
				throw new QuarkVValidationError(`Number too small at ${path || "root"} (min: ${schema.minimum})`, path, `number >= ${schema.minimum}`, value);
			}
			if (schema.maximum !== undefined && value > schema.maximum) {
				throw new QuarkVValidationError(`Number too large at ${path || "root"} (max: ${schema.maximum})`, path, `number <= ${schema.maximum}`, value);
			}
		}
	}

	/**
	 * Validates value against root schema (must be object)
	 */
	private validateSchema(value: QuarkVValue, schema: QuarkVSchema, path: string): void {
		// Root must always be an object
		if (typeof value !== "object" || value === null || Array.isArray(value)) {
			throw new QuarkVValidationError(`QuarkV root must be an object, got ${typeof value}`, path, "object", typeof value);
		}

		const obj = value as QuarkVObject;

		// Required fields
		if (schema.required) {
			for (const field of schema.required) {
				if (!(field in obj)) {
					throw new QuarkVValidationError(`Missing required field "${field}" at root`, path, `object with field "${field}"`, obj);
				}
			}
		}

		// Property validation
		if (schema.properties) {
			for (const [key, propSchema] of Object.entries(schema.properties)) {
				if (key in obj) {
					const propValue = obj[key];
					if (propValue !== undefined) {
						this.validateNestedSchema(propValue, propSchema, key);
					}
				}
			}
		}
	}
}

/**
 * Standalone parse function with type inference
 */
// With schema and readonly
export function parse<S extends QuarkVSchema>(
	input: string,
	options: ParseOptions & { schema: S; mutable?: false }
): DeepReadonly<InferSchema<S>>;
// With schema and mutable
export function parse<S extends QuarkVSchema>(
	input: string,
	options: ParseOptions & { schema: S; mutable: true }
): InferSchema<S>;
// Without schema, readonly
export function parse<const T extends string>(
	input: T,
	options?: ParseOptions & { mutable?: false }
): DeepReadonly<QuarkVValue>;
// Without schema, mutable
export function parse<T = QuarkVValue>(
	input: string,
	options: ParseOptions & { mutable: true }
): T;
// Implementation
export function parse(
	input: string,
	options: ParseOptions = {}
): any {
	const parser = new QuarkVParser(options);
	return parser.parse(input, options);
}
