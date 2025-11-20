import { describe, expect, it } from "vitest";
import { parse, stringify, QuarkVError } from "quarkv";

describe("QuarkV - Coverage Tests", () => {
	describe("Stringifier Coverage", () => {
		it("should stringify deeply nested structures", () => {
			const obj = {
				level1: {
					level2: {
						level3: {
							value: "deep",
						},
					},
				},
			};

			const result = stringify(obj);
			expect(result).toContain("level1:{level2:{level3:{value:deep}}}");
		});

		it("should handle arrays with null values", () => {
			const obj = { values: [1, null, 3] };
			const result = stringify(obj);
			expect(result).toContain("null");
		});

		it("should handle mixed object types in arrays", () => {
			const obj = {
				items: [{ id: 1 }, { name: "test" }],
			};

			const result = stringify(obj);
			const parsed = parse(result);

			expect(parsed).toEqual(obj);
		});

		it("should handle boolean values in stringification", () => {
			const obj = { yes: true, no: false };
			const result = stringify(obj);

			expect(result).toContain("yes:true");
			expect(result).toContain("no:false");
		});
	});

	describe("Parser Coverage", () => {
		it("should handle arrays at document root", () => {
			const input = "items[3]:a,b,c";
			const result = parse(input) as any;

			expect(result.items).toEqual(["a", "b", "c"]);
		});

		it("should handle empty document", () => {
			const input = "";
			const result = parse(input);

			expect(result).toEqual({});
		});

		it("should handle whitespace-only document", () => {
			const input = "   \n  \t  ";
			const result = parse(input);

			expect(result).toEqual({});
		});

		it("should parse scientific notation", () => {
			const input = "val:1.5e-10";
			const result = parse(input) as any;

			expect(result.val).toBe(1.5e-10);
		});
	});

	describe("ImmutabilityManager Coverage", () => {
		it("should cache frozen objects", () => {
			const input = "a:{b:{c:1}}";
			const result1 = parse(input);
			const result2 = parse(input);

			expect(Object.isFrozen(result1)).toBe(true);
			expect(Object.isFrozen(result2)).toBe(true);
		});

		it("should handle arrays with frozen objects", () => {
			const input = "items[2]:{id:1},{id:2}";
			const result = parse(input) as any;

			expect(Object.isFrozen(result.items[0])).toBe(true);
			expect(Object.isFrozen(result.items[1])).toBe(true);
		});
	});

	describe("StringCache Coverage", () => {
		it("should cache strings when interning enabled", () => {
			const input = "name:Alice|name:Bob|name:Carol";
			const result = parse(input, { interning: true }) as any;

			// Last value wins with duplicate keys
			expect(result.name).toBe("Carol");
		});

		it("should not cache when interning disabled", () => {
			const input = "a:1|b:2|c:3|d:4|e:5";
			const result = parse(input, { interning: false }) as any;

			expect(Object.keys(result)).toHaveLength(5);
		});
	});

	describe("Error Context Coverage", () => {
		it("should provide context for errors at start of file", () => {
			const input = "'{unclosed";

			try {
				parse(input);
				expect.fail("Should have thrown");
			} catch (e) {
				expect(e).toBeInstanceOf(QuarkVError);
				if (e instanceof QuarkVError && "line" in e) {
					expect((e as any).line).toBe(1);
					expect((e as any).column).toBeGreaterThanOrEqual(0);
				}
			}
		});
	});

	describe("Tokenizer Edge Cases", () => {
		it("should handle trailing pipe", () => {
			const input = "a:1|b:2|";
			const result = parse(input) as any;

			expect(result.a).toBe(1);
			expect(result.b).toBe(2);
		});

		it("should handle trailing comma in array", () => {
			const input = "arr[3]:a,b,c,";
			const result = parse(input) as any;

			expect(result.arr).toHaveLength(3);
		});
	});

	describe("ValueParser Edge Cases", () => {
		it("should parse negative zero", () => {
			const input = "val:-0";
			const result = parse(input) as any;

			expect(result.val).toBe(-0);
			expect(Object.is(result.val, -0)).toBe(true);
		});

		it("should parse numbers with leading zeros", () => {
			const input = "val:007";
			const result = parse(input) as any;

			expect(result.val).toBe(7);
		});

		it("should handle invalid escape sequences gracefully", () => {
			const input = "text:'hello\\xworld'";
			const result = parse(input) as any;

			// Invalid escape should just include the character
			expect(result.text).toContain("x");
		});
	});
});
