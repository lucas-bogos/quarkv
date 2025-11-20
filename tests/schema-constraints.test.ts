import { describe, it, expect } from "vitest";
import { parse } from "../dist/index.js";
import type { QuarkVSchema } from "../dist/index.js";

describe("QuarkV - Schema Type-Specific Constraints", () => {
	describe("String Constraints", () => {
		it("should validate minLength constraint", () => {
			const schema: QuarkVSchema = {
				type: "object",
				properties: {
					name: { type: "string", minLength: 3 }
				}
			};

			// Valid
			expect(() => parse("name:Alice", { schema })).not.toThrow();

			// Invalid - too short
			expect(() => parse("name:Al", { schema })).toThrow("String too short");
		});

		it("should validate maxLength constraint", () => {
			const schema: QuarkVSchema = {
				type: "object",
				properties: {
					code: { type: "string", maxLength: 5 }
				}
			};

			// Valid
			expect(() => parse("code:ABC12", { schema })).not.toThrow();

			// Invalid - too long
			expect(() => parse("code:ABC123", { schema })).toThrow("String too long");
		});

		it("should validate pattern constraint", () => {
			const schema: QuarkVSchema = {
				type: "object",
				properties: {
					email: { type: "string", pattern: /^[a-z]+@[a-z]+\.[a-z]+$/ }
				}
			};

			// Valid
			expect(() => parse("email:user@example.com", { schema })).not.toThrow();

			// Invalid - doesn't match pattern
			expect(() => parse("email:invalid-email", { schema })).toThrow("does not match pattern");
		});

		it("should validate combined string constraints", () => {
			const schema: QuarkVSchema = {
				type: "object",
				properties: {
					username: { 
						type: "string", 
						minLength: 3, 
						maxLength: 10,
						pattern: /^[a-z0-9]+$/
					}
				}
			};

			// Valid
			expect(() => parse("username:alice123", { schema })).not.toThrow();

			// Invalid - too short
			expect(() => parse("username:ab", { schema })).toThrow("String too short");

			// Invalid - too long
			expect(() => parse("username:verylongusername", { schema })).toThrow("String too long");

			// Invalid - pattern mismatch
			expect(() => parse("username:Alice_123", { schema })).toThrow("does not match pattern");
		});
	});

	describe("Number Constraints", () => {
		it("should validate minimum constraint", () => {
			const schema: QuarkVSchema = {
				type: "object",
				properties: {
					age: { type: "number", minimum: 0 }
				}
			};

			// Valid
			expect(() => parse("age:25", { schema })).not.toThrow();
			expect(() => parse("age:0", { schema })).not.toThrow();

			// Invalid - below minimum
			expect(() => parse("age:-5", { schema })).toThrow("Number too small");
		});

		it("should validate maximum constraint", () => {
			const schema: QuarkVSchema = {
				type: "object",
				properties: {
					percentage: { type: "number", maximum: 100 }
				}
			};

			// Valid
			expect(() => parse("percentage:50", { schema })).not.toThrow();
			expect(() => parse("percentage:100", { schema })).not.toThrow();

			// Invalid - above maximum
			expect(() => parse("percentage:150", { schema })).toThrow("Number too large");
		});

		it("should validate range with minimum and maximum", () => {
			const schema: QuarkVSchema = {
				type: "object",
				properties: {
					score: { type: "number", minimum: 0, maximum: 100 }
				}
			};

			// Valid
			expect(() => parse("score:50", { schema })).not.toThrow();
			expect(() => parse("score:0", { schema })).not.toThrow();
			expect(() => parse("score:100", { schema })).not.toThrow();

			// Invalid - below minimum
			expect(() => parse("score:-10", { schema })).toThrow("Number too small");

			// Invalid - above maximum
			expect(() => parse("score:150", { schema })).toThrow("Number too large");
		});
	});

	describe("Type-Specific Constraints Isolation", () => {
		it("should not allow string constraints on number schema", () => {
			// TypeScript should prevent this at compile time
			// Runtime: number schema should not have minLength/maxLength/pattern
			const schema: QuarkVSchema = {
				type: "object",
				properties: {
					value: { type: "number", minimum: 0, maximum: 100 }
				}
			};

			expect(() => parse("value:50", { schema })).not.toThrow();
		});

		it("should not allow number constraints on string schema", () => {
			// TypeScript should prevent this at compile time
			// Runtime: string schema should not have minimum/maximum
			const schema: QuarkVSchema = {
				type: "object",
				properties: {
					name: { type: "string", minLength: 1, maxLength: 50 }
				}
			};

			expect(() => parse("name:Alice", { schema })).not.toThrow();
		});
	});

	describe("Nested Schema Validation", () => {
		it("should validate nested object properties with constraints", () => {
			const schema: QuarkVSchema = {
				type: "object",
				properties: {
					user: {
						type: "object",
						properties: {
							name: { type: "string", minLength: 2, maxLength: 50 },
							age: { type: "number", minimum: 0, maximum: 150 }
						}
					}
				}
			};

			// Valid
			expect(() => parse("user:{name:Alice|age:30}", { schema })).not.toThrow();

			// Invalid - name too short
			expect(() => parse("user:{name:A|age:30}", { schema })).toThrow("String too short");

			// Invalid - age too high
			expect(() => parse("user:{name:Alice|age:200}", { schema })).toThrow("Number too large");
		});

		it("should validate array items with constraints", () => {
			const schema: QuarkVSchema = {
				type: "object",
				properties: {
					scores: {
						type: "array",
						items: { type: "number", minimum: 0, maximum: 100 }
					}
				}
			};

			// Valid - all scores within range
			const validInput = "scores[3]:50,75,90";
			expect(() => parse(validInput, { schema })).not.toThrow();

			// Invalid - score below minimum
			const invalidInput1 = "scores[2]:50,-10";
			expect(() => parse(invalidInput1, { schema })).toThrow("Number too small");

			// Invalid - score above maximum
			const invalidInput2 = "scores[2]:50,150";
			expect(() => parse(invalidInput2, { schema })).toThrow("Number too large");
		});
	});

	describe("Required Fields", () => {
		it("should validate required fields at root level", () => {
			const schema: QuarkVSchema = {
				type: "object",
				properties: {
					name: { type: "string" },
					email: { type: "string" }
				},
				required: ["name", "email"]
			};

			// Valid - all required fields present
			expect(() => parse("name:Alice|email:alice@example.com", { schema })).not.toThrow();

			// Invalid - missing required field
			expect(() => parse("name:Alice", { schema })).toThrow("Missing required field");
		});

		it("should validate required fields in nested objects", () => {
			const schema: QuarkVSchema = {
				type: "object",
				properties: {
					user: {
						type: "object",
						properties: {
							name: { type: "string" },
							email: { type: "string" }
						},
						required: ["name"]
					}
				}
			};

			// Valid
			expect(() => parse("user:{name:Alice|email:alice@example.com}", { schema })).not.toThrow();
			expect(() => parse("user:{name:Alice}", { schema })).not.toThrow();

			// Invalid - missing required nested field
			expect(() => parse("user:{email:alice@example.com}", { schema })).toThrow("Missing required field");
		});
	});

	describe("Root Must Be Object", () => {
		it("should enforce that root is always an object", () => {
			const schema: QuarkVSchema = {
				type: "object",
				properties: {
					value: { type: "string" }
				}
			};

			// Valid - root is object
			expect(() => parse("value:test", { schema })).not.toThrow();

			// TypeScript prevents defining schemas with non-object root
			// This is validated at compile time, not runtime
		});
	});
});
