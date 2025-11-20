/**
 * Demonstração Visual de Tipagem Inferida do Schema
 * Abra este arquivo no VS Code para ver o autocomplete funcionando!
 */

import { parse } from "../dist/index.js";

// ========================================
// EXEMPLO 1: Schema Simples
// ========================================

const userSchema = {
	type: "object" as const,
	properties: {
		name: { type: "string" as const },
		age: { type: "number" as const },
		active: { type: "boolean" as const }
	}
};

// Parse com schema - o TypeScript INFERE os tipos automaticamente!
const user = parse("name:Alice|age:30|active:true", { schema: userSchema });

// Experimente digitar "user." no VS Code - você verá:
// - user.name     (tipo: string)
// - user.age      (tipo: number)
// - user.active   (tipo: boolean)

console.log(user.name.toUpperCase());     // TypeScript sabe que é string!
console.log(user.age.toFixed(2));         // TypeScript sabe que é number!
console.log(user.active ? "Sim" : "Não"); // TypeScript sabe que é boolean!


// ========================================
// EXEMPLO 2: Schema Aninhado
// ========================================

const profileSchema = {
	type: "object" as const,
	properties: {
		id: { type: "number" as const },
		profile: {
			type: "object" as const,
			properties: {
				firstName: { type: "string" as const },
				lastName: { type: "string" as const },
				email: { type: "string" as const }
			}
		}
	}
};

const profile = parse("id:123|profile:{firstName:John|lastName:Doe|email:john@example.com}", { 
	schema: profileSchema 
});

// TypeScript sabe a estrutura aninhada completa!
// Experimente digitar "profile." ou "profile.profile."
console.log(profile.id);                      // number
console.log(profile.profile.firstName);       // string
console.log(profile.profile.email);           // string


// ========================================
// EXEMPLO 3: Arrays com Schema
// ========================================

const tagsSchema = {
	type: "object" as const,
	properties: {
		userId: { type: "number" as const },
		tags: {
			type: "array" as const,
			items: { type: "string" as const }
		}
	}
};

const userData = parse("userId:456|tags[3]:developer,typescript,nodejs", { 
	schema: tagsSchema 
});

// TypeScript sabe que tags é um array de strings!
console.log(userData.tags.map(t => t.toUpperCase()));  // readonly string[]
console.log(userData.tags[0].charAt(0));               // string methods funcionam!


// ========================================
// EXEMPLO 4: Com Readonly vs Mutable
// ========================================

const personSchema = {
	type: "object" as const,
	properties: {
		name: { type: "string" as const },
		age: { type: "number" as const }
	}
};

// Readonly (default) - objeto imutável
const readonlyPerson = parse("name:Bob|age:25", { schema: personSchema });
// readonlyPerson.age = 30; // ❌ ERRO: readonly property
console.log(readonlyPerson.name);

// Mutable - objeto mutável
const mutablePerson = parse("name:Bob|age:25", { schema: personSchema, mutable: true });
mutablePerson.age = 30; // ✅ OK! Pode modificar


console.log("\n✅ Tipagem inferida funciona perfeitamente!");
console.log("✅ Autocomplete no VS Code mostra todos os campos!");
console.log("✅ TypeScript valida os tipos em tempo de desenvolvimento!");
