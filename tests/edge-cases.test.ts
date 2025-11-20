import { describe, expect, it } from "vitest";
import {
	parse,
	stringify,
	QuarkVDepthError,
	QuarkVSyntaxError
} from "quarkv";

describe("QuarkV Parser - Edge Cases", () => {
	describe("Deeply Nested Structures", () => {
		it("should parse deeply nested objects", () => {
			const input = "a:{b:{c:{d:{e:value}}}}";
			const result = parse(input) as any;

			expect(result.a.b.c.d.e).toBe("value");
		});

		it("should parse nested arrays in objects", () => {
			const input = "data:{items[3]:1,2,3}";
			const result = parse(input) as any;

			expect(result.data.items).toEqual([1, 2, 3]);
		});

		it("should parse objects within arrays", () => {
			const input = "list[2]:{name:Alice},{name:Bob}";
			const result = parse(input) as any;

			expect(result.list).toHaveLength(2);
			expect(result.list[0].name).toBe("Alice");
			expect(result.list[1].name).toBe("Bob");
		});

		it("should enforce depth limit", () => {
			// Default maxDepth is 32 - test with arrays which trigger incrementDepth
			const input = "a:{b:{c:{d:{e:{f:{g:{h:{i:{j:{k:{l:{m:{n:{o:{p:{q:{r:{s:{t:{u:{v:{w:{x:{y:{z:{a1:{b1:{c1:{d1:{e1:{f1:{g1:value}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}";

			expect(() => parse(input, { maxDepth: 5 })).toThrow(QuarkVDepthError);
		});

		it("should allow custom maxDepth", () => {
			const input = "a:{b:{c:{d:value}}}";

			expect(() => parse(input, { maxDepth: 2 })).toThrow(QuarkVDepthError);
			expect(() => parse(input, { maxDepth: 10 })).not.toThrow();
		});
	});

	describe("Syntax Errors", () => {
		it("should throw on unterminated quoted string", () => {
			const input = "name:'Alice";

			expect(() => parse(input)).toThrow(QuarkVSyntaxError);
			expect(() => parse(input)).toThrow(/unterminated/i);
		});

		it("should handle missing value after colon", () => {
			const input = "name:";
			const result = parse(input) as any;

			// Empty unquoted value becomes empty string
			expect(result.name).toBe("");
		});

		it("should throw on missing closing brace", () => {
			const input = "obj:{name:Alice";

			expect(() => parse(input)).toThrow(QuarkVSyntaxError);
		});

		it("should throw on missing comma in uniform array", () => {
			const input = "users[2]{id,name}:1,Alice;2Bob";

			expect(() => parse(input)).toThrow(QuarkVSyntaxError);
		});

		it("should throw on missing semicolon in uniform array", () => {
			const input = "users[2]{id,name}:1,Alice2,Bob";

			expect(() => parse(input)).toThrow(QuarkVSyntaxError);
		});
	});

	describe("Empty and Whitespace Values", () => {
		it("should handle empty string values", () => {
			const input = "name:''|title:\"\"";
			const result = parse(input) as any;

			expect(result.name).toBe("");
			expect(result.title).toBe("");
		});

		it("should handle whitespace-only quoted strings", () => {
			const input = "space:'   '|tab:'\\t'";
			const result = parse(input) as any;

			expect(result.space).toBe("   ");
			expect(result.tab).toBe("\t");
		});

		it("should trim unquoted values", () => {
			const input = "value:  hello  ";
			const result = parse(input) as any;

			expect(result.value).toBe("hello");
		});

		it("should handle empty arrays", () => {
			const input = "tags[0]:";
			const result = parse(input) as any;

			expect(result.tags).toEqual([]);
		});
	});

	describe("Unicode and Special Characters", () => {
		it("should handle unicode characters", () => {
			const input = "emoji:🚀|chinese:你好|arabic:مرحبا";
			const result = parse(input) as any;

			expect(result.emoji).toBe("🚀");
			expect(result.chinese).toBe("你好");
			expect(result.arabic).toBe("مرحبا");
		});

		it("should handle unicode in quoted strings", () => {
			const input = "text:'Hello 世界 🌍'";
			const result = parse(input) as any;

			expect(result.text).toBe("Hello 世界 🌍");
		});

		it("should escape special characters correctly", () => {
			const input = "path:'C\\:\\\\Users\\\\file.txt'";
			const result = parse(input) as any;

			expect(result.path).toBe("C:\\Users\\file.txt");
		});

		it("should handle newlines in quoted strings", () => {
			const input = "multiline:'line1\\nline2\\nline3'";
			const result = parse(input) as any;

			expect(result.multiline).toBe("line1\nline2\nline3");
		});
	});

	describe("Large Arrays and Objects", () => {
		it("should handle large simple arrays", () => {
			const size = 1000;
			const items = Array.from({ length: size }, (_, i) => i).join(",");
			const input = `numbers[${size}]:${items}`;
			const result = parse(input) as any;

			expect(result.numbers).toHaveLength(size);
			expect(result.numbers[0]).toBe(0);
			expect(result.numbers[999]).toBe(999);
		});

		it("should handle large uniform arrays", () => {
			const size = 100;
			const rows = Array.from(
				{ length: size },
				(_, i) => `${i},item${i},true`
			).join(";");
			const input = `data[${size}]{id,name,active}:${rows}`;
			const result = parse(input) as any;

			expect(result.data).toHaveLength(size);
			expect(result.data[0]).toEqual({ id: 0, name: "item0", active: true });
			expect(result.data[99]).toEqual({ id: 99, name: "item99", active: true });
		});

		it("should handle objects with many fields", () => {
			const fields = Array.from({ length: 50 }, (_, i) => `field${i}:value${i}`).join(
				"|"
			);
			const result = parse(fields) as any;

			expect(Object.keys(result)).toHaveLength(50);
			expect(result.field0).toBe("value0");
			expect(result.field49).toBe("value49");
		});
	});

	describe("Number Edge Cases", () => {
		it("should parse various number formats", () => {
			const input = "int:42|negative:-123|float:3.14|exp:1e10|negExp:-2.5e-3";
			const result = parse(input) as any;

			expect(result.int).toBe(42);
			expect(result.negative).toBe(-123);
			expect(result.float).toBe(3.14);
			expect(result.exp).toBe(1e10);
			expect(result.negExp).toBe(-2.5e-3);
		});

		it("should parse zero correctly", () => {
			const input = "zero:0|negZero:-0";
			const result = parse(input) as any;

			expect(result.zero).toBe(0);
			expect(result.negZero).toBe(-0);
		});

		it("should handle infinity and large numbers", () => {
			const input = "large:9999999999999999";
			const result = parse(input) as any;

			expect(typeof result.large).toBe("number");
		});
	});

	describe("Boolean Edge Cases", () => {
		it("should only parse exact 'true' and 'false' as booleans", () => {
			const input = "t:True|f:FALSE|tr:TRUE";
			const result = parse(input) as any;

			// These should be strings, not booleans
			expect(result.t).toBe("True");
			expect(result.f).toBe("FALSE");
			expect(result.tr).toBe("TRUE");
		});
	});

	describe("Mixed Content", () => {
		it("should handle nested simple arrays in objects", () => {
			const input = "user:{name:Alice|tags[3]:a,b,c}";
			const result = parse(input) as any;

			expect(result.user.name).toBe("Alice");
			expect(result.user.tags).toEqual(["a", "b", "c"]);
		});
	});

	describe("Stringification Edge Cases", () => {
		it("should escape values that need escaping", () => {
			const obj = {
				pipe: "a|b",
				colon: "a:b",
				comma: "a,b",
				semicolon: "a;b",
				brace: "a{b}c",
				quote: "a'b",
			};

			const result = stringify(obj);

			// Stringifier now uses single quotes for better readability
			expect(result).toContain("pipe:'a|b'");
			expect(result).toContain("colon:'a:b'");
			expect(result).toContain("comma:'a,b'");
			expect(result).toContain("semicolon:'a;b'");
		});

		it("should handle objects with null prototype", () => {
			const obj = Object.create(null);
			obj.name = "test";
			obj.value = 42;

			const result = stringify(obj);

			expect(result).toContain("name:test");
			expect(result).toContain("value:42");
		});

		it("should stringify and parse special values", () => {
			const obj = {
				nullVal: null,
				boolTrue: true,
				boolFalse: false,
				num: 0,
				str: "",
			};

			const serialized = stringify(obj);
			const parsed = parse(serialized) as any;

			expect(parsed.nullVal).toBeNull();
			expect(parsed.boolTrue).toBe(true);
			expect(parsed.boolFalse).toBe(false);
			expect(parsed.num).toBe(0);
			expect(parsed.str).toBe("");
		});
	});

	describe("Immutability", () => {
		it("should deeply freeze nested structures", () => {
			const input = "a:{b:{c:{d:value}}}";
			const result = parse(input) as any;

			expect(Object.isFrozen(result)).toBe(true);
			expect(Object.isFrozen(result.a)).toBe(true);
			expect(Object.isFrozen(result.a.b)).toBe(true);
			expect(Object.isFrozen(result.a.b.c)).toBe(true);
		});

		it("should freeze arrays and their elements", () => {
			const input = "items[2]:{name:A},{name:B}";
			const result = parse(input) as any;

			expect(Object.isFrozen(result)).toBe(true);
			expect(Object.isFrozen(result.items)).toBe(true);
			expect(Object.isFrozen(result.items[0])).toBe(true);
			expect(Object.isFrozen(result.items[1])).toBe(true);
		});
	});

	describe("String Interning", () => {
		it("should intern repeated keys when enabled", () => {
			const input = "name:Alice|name:Bob|name:Carol";
			const result = parse(input, { interning: true }) as any;

			// Should have only the last value due to duplicate keys
			expect(result.name).toBe("Carol");
		});

		it("should work without interning", () => {
			const input = "a:1|b:2|c:3";
			const result = parse(input, { interning: false }) as any;

			expect(result).toEqual({ a: 1, b: 2, c: 3 });
		});
	});
});
