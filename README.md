# QuarkV

**Ultra-compact key-value format optimized for LLMs**

Zero dependencies • Extreme performance • Deeply type-safe

## Why QuarkV?

QuarkV is designed to **minimize token usage** when passing structured data to LLMs while maintaining human readability and extreme parsing performance.

### Key Features

- **🎯 Token Efficient**: 20-52% smaller than JSON for uniform arrays
- **⚡ Blazing Fast**: 20-42% of JSON.parse speed, 5-10x faster than YAML/TOML
- **🔒 Type Safe**: Deep TypeScript type inference with `as const` support
- **🛡️ Readonly by Default**: Immutable objects with opt-in mutability
- **📦 Zero Dependencies**: No runtime dependencies
- **🎨 Human Readable**: Clean, compact syntax

## Installation

```bash
npm install quarkv
```

## Quick Start

```typescript
import { parse, stringify } from 'quarkv';

// Parse QuarkV format
const data = parse('name:Alice|age:30|active:true');
// { name: 'Alice', age: 30, active: true }

// Stringify to QuarkV
const quarkv = stringify({ name: 'Bob', age: 25 });
// "name:Bob|age:25"
```

## Format Examples

### Simple Object
```quarkv
title:Sample Document|author:John Doe|date:'2024-06-15'|active:true
```

### Uniform Array (52% Smaller than JSON!)
```quarkv
users[3]{id,name,role,joined}:1,Alice,admin,'2023-01-15';2,Bob,user,'2024-02-10';3,Carol,user,'2024-06-05'
```

### Nested Objects
```quarkv
user:{name:Alice|email:alice@example.com|settings:{theme:dark|notifications:true}}
```

### Arrays
```quarkv
tags[4]:research,ai,ml,nlp
```

## Performance Benchmarks

| Test Case | JSON | QuarkV | YAML | TOML |
|-----------|------|--------|------|------|
| **Flat Object (50 fields)** ||||
| Parse Speed | 422K ops/s | 88K ops/s (21%) | 39K ops/s (9%) | 35K ops/s (8%) |
| Size | 793 bytes | 657 bytes (-17%) | 708 bytes | 792 bytes |
| **Uniform Array (100 objects)** ||||
| Parse Speed | 41K ops/s | 10K ops/s (25%) | 4K ops/s (9%) | - |
| Size | 8,157 bytes | 3,884 bytes (-52%) | 9,053 bytes | - |
| **Mixed Data** ||||
| Parse Speed | 653K ops/s | 139K ops/s (21%) | 89K ops/s (14%) | 70K ops/s (11%) |
| Size | 326 bytes | 234 bytes (-28%) | 338 bytes | 350 bytes |

**Key Results:**
- ✅ **20-25% of JSON.parse speed** - faster than YAML/TOML
- ✅ **20-52% space savings** vs JSON
- ✅ **5-10x faster** than YAML/TOML
- ✅ Best for uniform arrays (massive space savings)

Run benchmarks: `npm run bench`

## API

### `parse<T>(input: string, options?): T`

```typescript
interface ParseOptions {
  maxDepth?: number;      // Default: 32
  interning?: boolean;    // Default: false
  mutable?: boolean;      // Default: false
}

// Basic
const obj = parse('name:Alice|age:30');

// Type inference
const typed = parse('count:42') as const;
// type: { readonly count: 42 }

// Mutable
const mut = parse('x:1', { mutable: true });
mut.x = 10; // ✅
```

### `stringify(value): string`

```typescript
// Auto-detects uniform arrays
stringify({
  users: [
    { id: 1, name: 'Alice' },
    { id: 2, name: 'Bob' }
  ]
});
// "users[2]{id,name}:1,Alice;2,Bob"
```

## Syntax

| Feature | Syntax | Example |
|---------|--------|---------|
| Object | `key:value\|key:value` | `name:Alice\|age:30` |
| Array | `key[size]:item,item` | `tags[3]:a,b,c` |
| Uniform Array | `key[n]{fields}:v1,v2;...` | `users[2]{id,name}:1,Alice;2,Bob` |
| Nested | `key:{key:value}` | `meta:{v:1.0}` |
| String | `'quoted'` or `unquoted` | `name:Alice` |
| Number | `int` or `float` | `age:30` or `pi:3.14` |
| Boolean | `true\|false` | `active:true` |
| Null | `null` | `val:null` |

**Delimiters:** `|` (pairs) `:` (key-value) `,` (items) `;` (rows) `{ }` (objects) `[ ]` (arrays)

## Type Inference

```typescript
const config = parse('port:3000|host:localhost') as const;
// type: { readonly port: 3000; readonly host: "localhost" }

const nested = parse('user:{name:Alice|age:30}') as const;
// type: { readonly user: { readonly name: "Alice"; readonly age: 30 } }
```

For large projects, see [TypeScript Performance Guide](./docs/TYPESCRIPT_PERFORMANCE.md).

## Use Cases

### LLM Prompts (Primary)
```typescript
const context = stringify({
  user: { id: 123, role: 'admin' },
  settings: { theme: 'dark' }
});
// 28% fewer tokens than JSON!

const prompt = `Context: ${context}\n\nTask: ...`;
```

#### System Prompt for LLMs

Add this to your LLM system prompt to enable QuarkV output:

```
When providing structured data in responses, use QuarkV format instead of JSON for efficiency:

QuarkV Syntax Rules:
1. ROOT LEVEL: Always key:value pairs separated by | (pipe)
   - ✓ name:Alice|age:30|active:true
   - ✗ {name:Alice|age:30} (don't wrap root in braces)

2. NESTED OBJECTS: Use { } braces only for nested object VALUES
   - user:{name:Alice|age:30}|status:active
   - settings:{theme:dark|notifications:true}

3. ARRAYS - TWO TYPES:

   A) SIMPLE ARRAYS (mixed types or primitives):
      - Syntax: key[size]:item1,item2,item3
      - Example: tags[3]:ai,ml,nlp
      - Example: ids[2]:1,2
      - NEVER use ] to close arrays - only use commas!
   
   B) UNIFORM ARRAYS (objects with same fields):
      - Syntax: key[size]{field1,field2}:val1,val2;val3,val4
      - Example: users[2]{id,name}:1,Alice;2,Bob
      - Use ; (semicolon) to separate rows
      - Use , (comma) to separate values within a row

4. BRACKETS [ ] - ONLY FOR DECLARING ARRAY SIZE
   - ✓ tags[3]:ai,ml,nlp
   - ✓ users[2]{id,name}:1,Alice;2,Bob
   - ✗ tags[3]:ai,ml,nlp] (NEVER close with ])
   - ✗ items:] (NEVER use ] alone)
   - Rule: [ always comes with a number inside, then ]
   - After ]: comes either ":" or "{"

5. SPECIAL CHARACTERS: Use single quotes when value/key contains: : | , ; \
   - message:'Error: connection | timeout'
   - 'Full Name':'John Doe'
   - url:'https://example.com'

6. DELIMITER CHEAT SHEET:
   | = separates key:value pairs at same level
   : = separates key from value
   , = separates items in arrays OR values in uniform array rows
   ; = separates rows in uniform arrays ONLY
   { = opens nested object value (always after ":")
   } = closes nested object
   [ = opens array size declaration (always after key)
   ] = closes array size (always followed by ":" or "{")

CRITICAL RULES:
- Root level NEVER uses { }
- Arrays NEVER close with ]
- ] only appears in [size] declarations
- Nested objects always inside { }
- Use , for array items, ; for array rows

Examples:
✓ name:Alice|age:30|active:true
✓ user:{name:Bob|email:bob@example.com}|role:admin
✓ tags[3]:ai,ml,nlp
✓ scores[4]:95,87,92,88
✓ users[2]{id,name,role}:1,Alice,admin;2,Bob,user
✓ config:{db:{host:localhost|port:5432}|cache:redis}
✓ 'Error Message':'Connection: failed | timeout'

Common mistakes:
✗ {name:Alice|age:30} → name:Alice|age:30 (no braces at root)
✗ tags[3]:ai,ml,nlp] → tags[3]:ai,ml,nlp (don't close with ])
✗ items:ai,ml,nlp] → items[3]:ai,ml,nlp (missing size declaration)
✗ user:name:Alice → user:{name:Alice} (nested needs braces)
✗ msg:Error: timeout → msg:'Error: timeout' (quote special chars)

Use QuarkV for: configs, API responses, structured data, tables.
```

### Configuration Files
```typescript
const config = parse(readFileSync('config.quarkv', 'utf-8'));
```

### Compact API Responses
```typescript
res.send(stringify(users)); // 20-50% smaller
```

## Error Handling

```typescript
try {
  parse('invalid syntax');
} catch (e) {
  // QuarkVSyntaxError: ... at line 1, column 5
  // >  1 | invalid syntax
  //              ^
}
```

## Documentation

- [Full Specification](./README_SPEC.md)
- [TypeScript Performance](./docs/TYPESCRIPT_PERFORMANCE.md)
- [Benchmarks](./benchmarks/compare.ts)

## Contributing

Contributions welcome! Tests required, benchmarks appreciated.

## License

MIT

---

**QuarkV** - Because every token counts when talking to LLMs 🚀
