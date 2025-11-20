/**
 * Demonstração de Tipagem Inferida do Schema
 */
import { parse } from "./dist/index.js";
// Definir schema
const schema = {
    type: "object",
    properties: {
        name: { type: "string", minLength: 2 },
        age: { type: "number", minimum: 0, maximum: 150 },
        active: { type: "boolean" }
    },
    required: ["name", "age"]
};
// Parse com schema - TypeScript agora infere o tipo automaticamente!
const result = parse("name:Alice|age:30|active:true", { schema });
// TypeScript sabe que result tem as propriedades: name (string), age (number), active (boolean)
console.log("Nome:", result.name); // ✓ TypeScript sabe que é string
console.log("Idade:", result.age); // ✓ TypeScript sabe que é number
console.log("Ativo:", result.active); // ✓ TypeScript sabe que é boolean
// Exemplo com schema mais complexo
const userSchema = {
    type: "object",
    properties: {
        id: { type: "number" },
        profile: {
            type: "object",
            properties: {
                firstName: { type: "string" },
                lastName: { type: "string" },
                email: { type: "string" }
            }
        },
        tags: {
            type: "array",
            items: { type: "string" }
        }
    }
};
const user = parse("id:123|profile:{firstName:John|lastName:Doe|email:john@example.com}|tags[2]:developer,typescript", { schema: userSchema });
// TypeScript infere toda a estrutura aninhada!
console.log("User ID:", user.id); // number
console.log("First Name:", user.profile.firstName); // string
console.log("Email:", user.profile.email); // string
console.log("Tags:", user.tags); // readonly string[]
// Com mutable
const mutableUser = parse("id:456|profile:{firstName:Jane|lastName:Smith|email:jane@example.com}", {
    schema: userSchema,
    mutable: true
});
// Agora é mutável!
mutableUser.id = 789;
mutableUser.profile.email = "jane.smith@example.com";
console.log("\n✓ Tipagem inferida do schema funciona perfeitamente!");
