/**
 * QuarkV Type Definitions
 * Provides deep type inference and readonly support
 */

/**
 * Primitive types supported by QuarkV
 */
export type QuarkVPrimitive = string | number | boolean | null;

/**
 * QuarkV object type (can contain nested structures)
 */
export interface QuarkVObject {
	[key: string]: QuarkVValue;
}

/**
 * QuarkV array type
 */
export type QuarkVArray = QuarkVValue[];

/**
 * Any valid QuarkV value
 */
export type QuarkVValue =
	| QuarkVPrimitive
	| QuarkVObject
	| QuarkVArray;

/**
 * Deep readonly type - recursively makes all properties readonly
 */
export type DeepReadonly<T> = T extends QuarkVPrimitive
	? T
	: T extends Array<infer U>
		? readonly DeepReadonly<U>[]
		: T extends object
			? { readonly [K in keyof T]: DeepReadonly<T[K]> }
			: T;

/**
 * Mutable type - removes readonly from all properties
 */
export type Mutable<T> = T extends QuarkVPrimitive
	? T
	: T extends ReadonlyArray<infer U>
		? Mutable<U>[]
		: T extends object
			? { -readonly [K in keyof T]: Mutable<T[K]> }
			: T;

/**
 * Base schema types for each specific data type
 */
type StringSchema = {
	type: "string";
	minLength?: number;
	maxLength?: number;
	pattern?: RegExp;
};

type NumberSchema = {
	type: "number";
	minimum?: number;
	maximum?: number;
};

type BooleanSchema = {
	type: "boolean";
};

type NullSchema = {
	type: "null";
};

type ArraySchema = {
	type: "array";
	items?: QuarkVNestedSchema;
};

type ObjectSchema = {
	type: "object";
	properties?: Record<string, QuarkVNestedSchema>;
	required?: string[];
};

/**
 * Schema for nested properties (supports all types with type-specific constraints)
 */
export type QuarkVNestedSchema = 
	| StringSchema 
	| NumberSchema 
	| BooleanSchema 
	| NullSchema 
	| ArraySchema 
	| ObjectSchema;

/**
 * Schema definition for QuarkV validation
 * Note: Root level must always be an object type.
 */
export interface QuarkVSchema {
	type: "object";
	properties?: Record<string, QuarkVNestedSchema>;
	required?: string[];
}

/**
 * Parse options
 */
export interface ParseOptions<T = unknown> {
	/**
	 * Maximum nesting depth (default: 32)
	 */
	maxDepth?: number;

	/**
	 * Enable string interning for repeated keys (default: false)
	 */
	interning?: boolean;

	/**
	 * Return mutable objects instead of readonly (default: false)
	 */
	mutable?: boolean;

	/**
	 * Schema for validation (optional)
	 */
	schema?: QuarkVSchema;

	/**
	 * Type parameter for inference
	 */
	_type?: T;
}

/**
 * Infer QuarkV type from string literal
 * Provides deep type inference with as const assertion
 */
export type InferQuarkV<T extends string> = T extends `${infer _}`
	? QuarkVValue
	: never;

/**
 * Infer type from nested schema definition
 */
export type InferNestedSchema<S extends QuarkVNestedSchema> = 
	S extends { type: "string" }
		? string
	: S extends { type: "number" }
		? number
	: S extends { type: "boolean" }
		? boolean
	: S extends { type: "null" }
		? null
	: S extends { type: "array"; items: infer I }
		? I extends QuarkVNestedSchema
			? InferNestedSchema<I>[]
			: unknown[]
	: S extends { type: "array" }
		? unknown[]
	: S extends { type: "object"; properties: infer P }
		? P extends Record<string, QuarkVNestedSchema>
			? { [K in keyof P]: P[K] extends QuarkVNestedSchema ? InferNestedSchema<P[K]> : never }
			: Record<string, unknown>
	: S extends { type: "object" }
		? Record<string, unknown>
	: never;

/**
 * Infer type from root schema definition (must be object)
 */
export type InferSchema<S extends QuarkVSchema> = 
	S["properties"] extends Record<string, QuarkVNestedSchema>
		? { [K in keyof S["properties"]]: InferNestedSchema<S["properties"][K]> }
		: Record<string, unknown>;
