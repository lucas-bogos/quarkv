# Schema Type Inference - QuarkV

## 🎉 Nova Funcionalidade: Tipagem Inferida do Schema!

Quando você passa um `schema` para a função `parse()`, o TypeScript agora **infere automaticamente** os tipos do objeto retornado!

## Como Usar

### Exemplo Básico

```typescript
import { parse } from "quarkv";

// Defina o schema com 'as const'
const schema = {
  type: "object" as const,
  properties: {
    name: { type: "string" as const },
    age: { type: "number" as const },
    active: { type: "boolean" as const }
  }
};

// Parse com schema - TypeScript infere os tipos!
const user = parse("name:Alice|age:30|active:true", { schema });

// ✅ TypeScript sabe que:
user.name    // string
user.age     // number
user.active  // boolean

// ✅ Autocomplete funciona perfeitamente!
user.name.toUpperCase();  // OK - métodos de string
user.age.toFixed(2);      // OK - métodos de number
```

### Schema Aninhado

```typescript
const profileSchema = {
  type: "object" as const,
  properties: {
    id: { type: "number" as const },
    profile: {
      type: "object" as const,
      properties: {
        firstName: { type: "string" as const },
        email: { type: "string" as const }
      }
    }
  }
};

const data = parse("id:123|profile:{firstName:John|email:john@example.com}", { 
  schema: profileSchema 
});

// ✅ TypeScript infere toda a estrutura aninhada!
data.id                    // number
data.profile.firstName     // string
data.profile.email         // string
```

### Arrays

```typescript
const tagsSchema = {
  type: "object" as const,
  properties: {
    tags: {
      type: "array" as const,
      items: { type: "string" as const }
    }
  }
};

const data = parse("tags[3]:ai,ml,typescript", { schema: tagsSchema });

// ✅ TypeScript sabe que é um array de strings!
data.tags              // readonly string[]
data.tags.map(...)     // OK - métodos de array
data.tags[0].charAt()  // OK - métodos de string
```

### Mutable vs Readonly

```typescript
const schema = {
  type: "object" as const,
  properties: {
    name: { type: "string" as const },
    age: { type: "number" as const }
  }
};

// Readonly (padrão)
const readonlyUser = parse("name:Bob|age:25", { schema });
// readonlyUser.age = 30;  // ❌ ERRO: propriedade readonly

// Mutable
const mutableUser = parse("name:Bob|age:25", { schema, mutable: true });
mutableUser.age = 30;  // ✅ OK!
```

## Benefícios

✅ **Autocomplete Completo**: Seu editor mostra todos os campos disponíveis  
✅ **Type Safety**: Erros de tipo detectados em tempo de desenvolvimento  
✅ **Refactoring Seguro**: Mudanças no schema refletem automaticamente no código  
✅ **Sem Cast Manual**: Não precisa de `as User` ou type assertions  
✅ **Documentação Viva**: O schema serve como documentação dos tipos

## Importante

- Use `as const` em todos os tipos do schema para habilitar a inferência
- Funciona com schemas de qualquer complexidade (aninhados, arrays, etc.)
- Compatível com validação em runtime do schema

## Demonstração

Abra o arquivo `DEMO-schema-types.ts` no VS Code e veja o autocomplete funcionando!

```bash
# Compilar e executar a demonstração
npx tsc DEMO-schema-types.ts --module esnext --target es2022 --moduleResolution bundler
node DEMO-schema-types.js
```

## Antes vs Depois

### ❌ Antes (sem schema)
```typescript
const data = parse("name:Alice|age:30");
data.name  // ❌ TypeScript não sabe o tipo (QuarkVValue)
```

### ✅ Depois (com schema)
```typescript
const schema = {
  type: "object" as const,
  properties: {
    name: { type: "string" as const },
    age: { type: "number" as const }
  }
};

const data = parse("name:Alice|age:30", { schema });
data.name  // ✅ string - TypeScript infere automaticamente!
data.age   // ✅ number - TypeScript infere automaticamente!
```

---

**Aproveite a tipagem automática e desenvolva com mais segurança! 🚀**
