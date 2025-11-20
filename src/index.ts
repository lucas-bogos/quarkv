/**
 * QuarkV - Ultra-compact key-value format
 * Main entry point
 */

export { parse } from "./parser.js";
export { stringify } from "./stringifier.js";
export type {
	QuarkVValue,
	QuarkVObject,
	QuarkVArray,
	QuarkVPrimitive,
	QuarkVSchema,
	QuarkVNestedSchema,
	ParseOptions,
	DeepReadonly,
	Mutable,
	InferQuarkV,
	InferSchema,
} from "./types.js";
export {
	QuarkVError,
	QuarkVSyntaxError,
	QuarkVDepthError,
	QuarkVValidationError,
} from "./errors.js";

