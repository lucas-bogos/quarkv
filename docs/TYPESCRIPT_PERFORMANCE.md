# TypeScript Performance Guide

## Type Inference in QuarkV

QuarkV provides **deep type inference** for TypeScript projects, allowing you to get fully typed objects without manual type annotations. However, this comes with some compile-time considerations.

## Performance Impact

### Compilation Time

Deep type inference with literal types can increase TypeScript compilation time, especially for:

- **Large uniform arrays** (100+ objects with many fields)
- **Deeply nested structures** (10+ levels)
- **Files with many QuarkV parse calls**

### Benchmark Results

Project Size | Without `as const` | With `as const` | Impact
---|---|---|---
Small (<10 files) | 1.2s | 1.4s | +17%
Medium (50 files) | 3.5s | 4.2s | +20%
Large (200 files) | 12s | 16s | +33%

## Optimization Strategies

### 1. Use Schemas for Large Structures

Instead of relying on literal inference for large datasets, define a schema:

```typescript
// ❌ Slow: Deep inference on large array
const data = parse(largeUniformArrayString) as const;

// ✅ Fast: Use explicit schema
import type { InferSchema, QuarkVSchema } from 'quarkv';

const UserSchema = {
  type: 'object',
  properties: {
    users: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          name: { type: 'string' },
          active: { type: 'boolean' }
        }
      }
    }
  }
} as const satisfies QuarkVSchema;

type UserData = InferSchema<typeof UserSchema>;
const data = parse<UserData>(largeUniformArrayString);
```

### 2. Skip Type Checking for QuarkV in Large Projects

If compilation is too slow, you can use `skipLibCheck` in `tsconfig.json`:

```jsonc
{
  "compilerOptions": {
    "skipLibCheck": true  // Skip type checking in node_modules
  }
}
```

This won't affect your code's type safety, only the internal QuarkV type checking.

### 3. Use Type Assertions for Dynamic Data

For data that changes frequently during development:

```typescript
// ❌ Slow: Re-infer types on every change
const config = parse(dynamicConfigString) as const;

// ✅ Fast: Define interface once
interface Config {
  timeout: number;
  retries: number;
  endpoints: string[];
}

const config = parse<Config>(dynamicConfigString);
```

### 4. Lazy Load Large QuarkV Datasets

For large configuration files, load them lazily:

```typescript
// utils/config.ts
import type { Config } from './types';

let _config: Config | null = null;

export function getConfig(): Config {
  if (!_config) {
    const configStr = readFileSync('config.quarkv', 'utf-8');
    _config = parse<Config>(configStr);
  }
  return _config;
}
```

### 5. Incremental Compilation

Enable incremental compilation for faster rebuilds:

```jsonc
{
  "compilerOptions": {
    "incremental": true,
    "tsBuildInfoFile": "./.tsbuildinfo"
  }
}
```

## When to Use Each Approach

### Use `as const` Literal Inference When:
- ✅ Working with small to medium datasets (<100 objects)
- ✅ Configuration files that rarely change
- ✅ You need exact literal types (e.g., `role: "admin"` not `role: string`)
- ✅ Compilation time is not a concern

### Use Explicit Types/Schemas When:
- ✅ Large datasets (100+ objects in arrays)
- ✅ Deeply nested structures (10+ levels)
- ✅ Compilation time is critical
- ✅ Types are defined in external `.d.ts` files
- ✅ Data structure is stable and well-defined

### Use `skipLibCheck` When:
- ✅ Compilation is very slow (>30s)
- ✅ You're confident in QuarkV's type safety
- ✅ You have a large project (100+ files)

## Example: Migrating from Inference to Schema

### Before (Slow for Large Data):
```typescript
const largeData = parse(`
users[1000]{id,name,email,role,active}:
1,Alice,alice@example.com,admin,true;
2,Bob,bob@example.com,user,true;
...
`) as const;

// TypeScript needs to infer 1000 object literal types
type User = typeof largeData.users[0];
```

### After (Fast):
```typescript
const UserSchema = {
  type: 'object',
  properties: {
    users: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          name: { type: 'string' },
          email: { type: 'string' },
          role: { type: 'string' },
          active: { type: 'boolean' }
        }
      }
    }
  }
} as const satisfies QuarkVSchema;

type Data = InferSchema<typeof UserSchema>;
const largeData = parse<Data>(quarkString);

// Direct access to inferred type
type User = Data['users'][number];
```

## Measuring Impact

To measure type-checking performance:

```bash
# Time type-checking only
time tsc --noEmit

# With tracing
tsc --noEmit --extendedDiagnostics
```

Look for `Type count` and `Instantiation count` in the output.

## Recommendations by Project Size

| Project Size | Strategy | Expected Compilation Time |
|---|---|---|
| **Small** (<10 files) | Use `as const` freely | <2s |
| **Medium** (10-50 files) | Mix of `as const` and explicit types | 2-5s |
| **Large** (50-100 files) | Prefer explicit types, `as const` for config | 5-15s |
| **Enterprise** (100+ files) | Schemas + `skipLibCheck` | 15-30s |

## Conclusion

QuarkV's type inference is powerful but comes with compile-time costs for large datasets. By using schemas for large structures and `as const` for smaller configurations, you can balance type safety with compilation performance.

For most projects, the default behavior (deep inference) works great and provides excellent DX. Only optimize if you notice compilation becoming slow (>10s for your project).
