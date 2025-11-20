import { parse, stringify } from "../dist/index.js";

// Teste 1: Tipagem e prototype normal
const parsedData = parse("key1:value1|key2:42|key3:true") as any;
console.log("Parsed Data:", parsedData);
console.log("key1:", parsedData.key1);
console.log("Has normal prototype?", Object.getPrototypeOf(parsedData) === Object.prototype);

// Teste 2: Roundtrip
const json = { key1: "value1", key2: 42, key3: "teste" };
console.log("\nOriginal JSON:", json);

const quarkv = stringify(json);
console.log("QuarkV String:", quarkv);

const reparsedData = parse(quarkv) as any;
console.log("Reparsed Data:", reparsedData);
console.log("Has normal prototype?", Object.getPrototypeOf(reparsedData) === Object.prototype);

// Teste 3: Schema validation com TIPAGEM INFERIDA! 🎉
try {
	const schema = {
		type: "object" as const,
		properties: {
			name: { type: "string" as const, minLength: 2 },
			age: { type: "number" as const, minimum: 0, maximum: 150 },
			active: { type: "boolean" as const }
		},
		required: ["name", "age"]
	};

	// Valid data - TypeScript agora INFERE os tipos automaticamente!
	console.log("\n--- Testing Schema Validation with Type Inference ---");
	const validData = parse("name:Alice|age:30|active:true", { schema });
	console.log("✓ Valid data parsed:", validData);
	
	// TypeScript sabe que validData tem:
	// - name: string
	// - age: number  
	// - active: boolean
	console.log("  - Name (string):", validData.name.toUpperCase()); // TypeScript sabe que é string!
	console.log("  - Age (number):", validData.age.toFixed(0));      // TypeScript sabe que é number!
	console.log("  - Active (boolean):", validData.active ? "Yes" : "No"); // TypeScript sabe que é boolean!

	// Invalid data - should throw
	try {
		parse("name:A|age:30", { schema }); // name too short
		console.log("✗ Should have thrown error for short name");
	} catch (e: any) {
		console.log("✓ Caught validation error:", e.message);
	}

	// Invalid data - missing required field
	try {
		parse("name:Alice", { schema }); // missing age
		console.log("✗ Should have thrown error for missing age");
	} catch (e: any) {
		console.log("✓ Caught validation error:", e.message);
	}

	// Invalid data - wrong type
	try {
		parse("name:Alice|age:not-a-number", { schema }); // age is string
		console.log("✗ Should have thrown error for wrong type");
	} catch (e: any) {
		console.log("✓ Caught validation error:", e.message);
	}

	// Out of range
	try {
		parse("name:Alice|age:200", { schema }); // age > 150
		console.log("✗ Should have thrown error for age out of range");
	} catch (e: any) {
		console.log("✓ Caught validation error:", e.message);
	}

	console.log("\n✓ All schema validation tests passed!");
} catch (e: any) {
	console.error("Schema test failed:", e);
}

