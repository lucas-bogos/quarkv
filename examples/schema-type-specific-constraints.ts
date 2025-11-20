/**
 * Demonstração: Constraints específicas por tipo
 * 
 * Agora o TypeScript mostra apenas as propriedades relevantes para cada tipo!
 */

import type { QuarkVNestedSchema } from "../dist/index.js";

// ========================================
// ANTES: Todas as propriedades apareciam para todos os tipos
// ========================================
// interface QuarkVNestedSchema {
//   type: "string" | "number" | "boolean" | ...
//   minLength?: number;     // ❌ Aparecia até para numbers!
//   maxLength?: number;     // ❌ Aparecia até para booleans!
//   minimum?: number;       // ❌ Aparecia até para strings!
//   maximum?: number;       // ❌ Confuso!
//   pattern?: RegExp;       // ❌ Não fazia sentido para numbers
//   ...
// }

// ========================================
// AGORA: Autocomplete inteligente por tipo!
// ========================================

// 1️⃣ STRING SCHEMA - mostra apenas constraints de string
const stringSchema: QuarkVNestedSchema = {
	type: "string",
	minLength: 3,      // ✅ Aparece!
	maxLength: 50,     // ✅ Aparece!
	pattern: /^[a-z]+$/ // ✅ Aparece!
	// minimum: 10,    // ❌ TypeScript erro! Propriedade não existe em StringSchema
	// maximum: 100,   // ❌ TypeScript erro! Não faz sentido para string
};
console.log(stringSchema);

// 2️⃣ NUMBER SCHEMA - mostra apenas constraints de número
const numberSchema: QuarkVNestedSchema = {
	type: "number",
	minimum: 0,        // ✅ Aparece!
	maximum: 100       // ✅ Aparece!
	// minLength: 5,   // ❌ TypeScript erro! Propriedade não existe em NumberSchema
	// pattern: /./,   // ❌ TypeScript erro! Não faz sentido para number
};
console.log(numberSchema);

// 3️⃣ BOOLEAN SCHEMA - sem constraints (apenas type)
const booleanSchema: QuarkVNestedSchema = {
	type: "boolean"
	// minLength: 1,   // ❌ TypeScript erro!
	// minimum: 0,     // ❌ TypeScript erro!
};
console.log(booleanSchema);

// 4️⃣ ARRAY SCHEMA - mostra apenas items
const arraySchema: QuarkVNestedSchema = {
	type: "array",
	items: {           // ✅ Aparece!
		type: "string",
		minLength: 1
	}
	// minimum: 0,     // ❌ TypeScript erro!
	// properties: {}, // ❌ TypeScript erro!
};
console.log(arraySchema);

// 5️⃣ OBJECT SCHEMA - mostra apenas properties e required
const objectSchema: QuarkVNestedSchema = {
	type: "object",
	properties: {      // ✅ Aparece!
		name: { type: "string" }
	},
	required: ["name"] // ✅ Aparece!
	// items: {},      // ❌ TypeScript erro!
	// minLength: 5,   // ❌ TypeScript erro!
};
console.log(objectSchema);

// 6️⃣ NULL SCHEMA - apenas type
const nullSchema: QuarkVNestedSchema = {
	type: "null"
	// Nenhuma outra propriedade faz sentido!
};
console.log(nullSchema);

// ========================================
// BENEFÍCIOS
// ========================================

console.log("✅ Autocomplete inteligente");
console.log("✅ TypeScript previne erros em tempo de desenvolvimento");
console.log("✅ Menos confusão - só vê o que é relevante");
console.log("✅ Melhor DX (Developer Experience)");

// Experimente no VS Code:
// 1. Digite "const test: QuarkVNestedSchema = { type: 'string', " e veja o autocomplete
// 2. Mude para type: 'number' e veja que as sugestões mudam!
// 3. Tente adicionar 'minimum' em um string schema - TypeScript vai reclamar!
