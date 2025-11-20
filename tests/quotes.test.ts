import { describe, it, expect } from "vitest";
import { parse, stringify } from "../dist/index.js";

describe("QuarkV - Quoted Keys and Values", () => {
	describe("Quoted Keys", () => {
		it("should parse keys with single quotes", () => {
			const input = "'Palavra Chave':valor|nome:Alice";
			const result = parse(input) as any;

			expect(result["Palavra Chave"]).toBe("valor");
			expect(result.nome).toBe("Alice");
		});

		it("should parse keys with double quotes", () => {
			const input = '"Palavra Chave":valor|nome:Alice';
			const result = parse(input) as any;

			expect(result["Palavra Chave"]).toBe("valor");
			expect(result.nome).toBe("Alice");
		});

		it("should parse keys with spaces using single quotes", () => {
			const input = "'Full Name':'John Doe'|age:30";
			const result = parse(input) as any;

			expect(result["Full Name"]).toBe("John Doe");
			expect(result.age).toBe(30);
		});

		it("should parse keys with spaces using double quotes", () => {
			const input = '"Full Name":"John Doe"|age:30';
			const result = parse(input) as any;

			expect(result["Full Name"]).toBe("John Doe");
			expect(result.age).toBe(30);
		});

		it("should parse keys with special characters", () => {
			const input = "'key:with:colons':'value'|'key|with|pipes':'value2'";
			const result = parse(input) as any;

			expect(result["key:with:colons"]).toBe("value");
			expect(result["key|with|pipes"]).toBe("value2");
		});

		it("should handle escaped quotes in quoted keys", () => {
			const input = "'key\\'with\\'quotes':value";
			const result = parse(input) as any;

			expect(result["key'with'quotes"]).toBe("value");
		});

		it("should stringify keys with spaces using single quotes", () => {
			const obj = { "Full Name": "John Doe", age: 30 };
			const result = stringify(obj);

			expect(result).toContain("'Full Name':");
			expect(result).toContain("age:30");
		});

		it("should stringify keys with special characters using quotes", () => {
			const obj = { "key:with:colons": "value", "normal": "value2" };
			const result = stringify(obj);

			expect(result).toContain("'key:with:colons':");
			expect(result).toContain("normal:"); // No quotes for normal keys
			expect(result).not.toContain("'normal'");
		});

		it("should not quote normal keys", () => {
			const obj = { name: "Alice", age_30: 42, user_id: 123 };
			const result = stringify(obj);

			expect(result).not.toContain("'name'");
			expect(result).not.toContain("'age_30'");
			expect(result).not.toContain("'user_id'");
		});
	});

	describe("Quoted Values", () => {
		it("should parse values with single quotes", () => {
			const input = "note:'Check: 1|2,3'";
			const result = parse(input) as any;

			expect(result.note).toBe("Check: 1|2,3");
		});

		it("should parse values with double quotes", () => {
			const input = 'note:"Check: 1|2,3"';
			const result = parse(input) as any;

			expect(result.note).toBe("Check: 1|2,3");
		});

		it("should parse values with reserved characters using quotes", () => {
			const input = "text:'has : colon, comma and | pipe'";
			const result = parse(input) as any;

			expect(result.text).toBe("has : colon, comma and | pipe");
		});

		it("should handle escaped quotes in quoted values", () => {
			const input = "quote:'it\\'s working'";
			const result = parse(input) as any;

			expect(result.quote).toBe("it's working");
		});

		it("should stringify values with reserved chars using single quotes", () => {
			const obj = { note: "Check: 1|2,3", text: "a;b" };
			const result = stringify(obj);

			expect(result).toContain("note:'Check: 1|2,3'");
			expect(result).toContain("text:'a;b'");
		});

		it("should not quote values without reserved characters", () => {
			const obj = { name: "Alice", city: "NewYork" };
			const result = stringify(obj);

			expect(result).toBe("name:Alice|city:NewYork");
			expect(result).not.toContain("'Alice'");
			expect(result).not.toContain("'NewYork'");
		});
	});

	describe("Roundtrip with Quotes", () => {
		it("should roundtrip keys with spaces", () => {
			const original = { "Full Name": "John Doe", "Age Group": "thirty to forty" };
			const stringified = stringify(original);
			const parsed = parse(stringified);

			expect(parsed).toEqual(original);
		});

		it("should roundtrip values with reserved characters", () => {
			const original = { 
				note1: "has : colon",
				note2: "has | pipe",
				note3: "has , comma",
				note4: "has ; semicolon"
			};
			const stringified = stringify(original);
			const parsed = parse(stringified);

			expect(parsed).toEqual(original);
		});

		it("should roundtrip both quoted keys and values", () => {
			const original = {
				"Palavra Chave": "valor: com | caracteres, especiais; aqui",
				"Nome Completo": "João: Silva | Souza, Jr.; PhD"
			};
			const stringified = stringify(original);
			const parsed = parse(stringified);

			expect(parsed).toEqual(original);
		});

		it("should roundtrip mixed quoted and unquoted", () => {
			const original = {
				normal: "value",
				"Quoted Key": "normal value",
				"Another Key": "value: with | special, chars"
			};
			const stringified = stringify(original);
			const parsed = parse(stringified);

			expect(parsed).toEqual(original);
		});
	});

	describe("Edge Cases with Quotes", () => {
		it("should handle empty quoted keys", () => {
			const input = "'':value";
			const result = parse(input) as any;

			expect(result[""]).toBe("value");
		});

		it("should handle empty quoted values", () => {
			const input = "key:''";
			const result = parse(input) as any;

			expect(result.key).toBe("");
		});

		it("should handle nested objects with quoted keys", () => {
			const obj = {
				"Outer Key": {
					"Inner Key": "value",
					normal: 42
				}
			};
			const stringified = stringify(obj);
			const parsed = parse(stringified);

			expect(parsed).toEqual(obj);
		});

		it("should handle arrays with quoted keys", () => {
			const obj = {
				"Array Key": [1, 2, 3],
				normal: [4, 5, 6]
			};
			const stringified = stringify(obj);
			const parsed = parse(stringified);

			expect(parsed).toEqual(obj);
		});
	});
});
