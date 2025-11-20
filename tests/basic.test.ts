/**
 * Basic QuarkV Parser Tests
 * Testing core functionality from spec examples
 */

import { describe, expect, expectTypeOf, it } from "vitest";
import { parse, stringify } from "quarkv";

describe("QuarkV Parser - Basic Functionality", () => {
	describe("Example 6.1: Simple Object", () => {
		it("should parse simple object", () => {
			const input =
				"title:Sample Document|author:John Doe|date:'2024-06-15'|active:true";
			const result = parse(input);

			expect(result).toEqual({
				title: "Sample Document",
				author: "John Doe",
				date: "2024-06-15",
				active: true,
			});
		});

		it("should stringify simple object", () => {
			const obj = {
				title: "Sample Document",
				author: "John Doe",
				date: "2024-06-15",
				active: true,
			};

			const result = stringify(obj);
			expect(result).toContain("title:Sample Document");
			expect(result).toContain("author:John Doe");
			expect(result).toContain("active:true");
		});
	});

	describe("Example 6.2: Uniform Array", () => {
		it("should parse uniform array of objects", () => {
			const input =
				"users[3]{id,name,role,joined}:1,Alice,admin,'2023-01-15';2,Bob,user,'2024-02-10';3,Carol,user,'2024-06-05'";

			const result = parse(input) as any;

			expect(result.users).toHaveLength(3);
			expect(result.users[0]).toEqual({
				id: 1,
				name: "Alice",
				role: "admin",
				joined: "2023-01-15",
			});
		});

		it("should stringify uniform array", () => {
			const obj = {
				users: [
					{ id: 1, name: "Alice", role: "admin" },
					{ id: 2, name: "Bob", role: "user" },
				],
			};

			const result = stringify(obj);
			expect(result).toContain("users[2]{id,name,role}");
		});
	});

	describe("Primitives", () => {
		it("should parse numbers", () => {
			const result = parse("count:42|price:99.99|negative:-10") as any;

			expect(result.count).toBe(42);
			expect(result.price).toBe(99.99);
			expect(result.negative).toBe(-10);
		});

		it("should parse booleans", () => {
			const result = parse("active:true|disabled:false") as any;

			expect(result.active).toBe(true);
			expect(result.disabled).toBe(false);
		});

		it("should parse null", () => {
			const result = parse("value:null") as any;

			expect(result.value).toBe(null);
		});

		it("should parse strings", () => {
			const result = parse("name:Alice|city:New York") as any;

			expect(result.name).toBe("Alice");
			expect(result.city).toBe("New York");
		});
	});

	describe("Escaping", () => {
		it("should handle escaped characters", () => {
			const input = "note:Check\\: 1\\|2\\,3\\,2\\,1";
			const result = parse(input) as any;

			expect(result.note).toBe("Check: 1|2,3,2,1");
		});

		it("should escape when stringifying", () => {
			const obj = { note: "Check: 1|2,3" };
			const result = stringify(obj);

			// Now uses single quotes instead of backslash escapes
			expect(result).toBe("note:'Check: 1|2,3'");
		});
	});

	describe("Simple Arrays", () => {
		it("should parse simple array", () => {
			const input = "tags[4]:research,ai,ml,'2024'";
			const result = parse(input) as any;

			expect(result.tags).toEqual(["research", "ai", "ml", "2024"]);
		});

		it("should stringify simple array", () => {
			const obj = { tags: ["ai", "ml", "nlp"] };
			const result = stringify(obj);

			expect(result).toContain("tags[3]:ai,ml,nlp");
		});
	});

	describe("Immutability", () => {
		it("should return readonly objects by default", () => {
			const result = parse("name:Alice|age:30") as any;

			expect(Object.isFrozen(result)).toBe(true);
		});

		it("should allow mutable objects when opted-in", () => {
			const result = parse("name:Alice|age:30", { mutable: true }) as any;

			expect(Object.isFrozen(result)).toBe(false);
		});
	});

	describe("Roundtrip", () => {
		it("should maintain data integrity on parse→stringify→parse", () => {
			const original = {
				id: 123,
				name: "Test User",
				active: true,
				score: 95.5,
				tags: ["tag1", "tag2"],
			};

			const stringified = stringify(original);
			const parsed = parse(stringified, { mutable: true });

			expect(parsed).toEqual(original);
		});
	});

	describe("Type Inference", () => {
		it("should infer types correctly", () => {
			const result = parse("id:123|name:Alice|active:true");

			// TypeScript should infer proper types (not any)
			expectTypeOf(result).not.toBeAny();
		});
	});
});
