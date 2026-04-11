# proto-to-nuxt

Generate Nuxt-ready gRPC clients from local `.proto` files in seconds.

`proto-to-nuxt` is a local-first CLI that turns Buf / Protobuf-ES / Connect service definitions into a Nuxt 3 friendly client layer you can inspect, type-check, and ship.

## Problem

gRPC frontend integration is still more painful than it should be.

Even with modern Connect tooling, teams usually still need to:

- run Protobuf code generation themselves
- figure out which generated service descriptors to import
- wire Connect clients manually
- repeat the same unary `{ data, error }` wrapper pattern
- hand-build `useAsyncData()` helpers for Nuxt pages and composables

## Solution

`proto-to-nuxt` generates a thin, readable wrapper layer on top of the modern Connect stack:

- `generated/proto/` with `protoc-gen-es` output
- `generated/nuxt/transport.ts` for shared Connect transport setup
- `generated/nuxt/create<ServiceName>Client.ts` for typed factories
- `generated/nuxt/use<ServiceName>.ts` for Nuxt-friendly RPC access
- `generated/nuxt/helpers.ts` for shared generated helper utilities
- `generated/nuxt/plugin.ts` for optional shared client injection
- `generated/nuxt/index.ts` for barrel exports

Everything runs locally on the developer machine. No telemetry. No SaaS backend. No auth or license layer.

## Before / After

Before:

```ts
import { createClient } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { UserService } from "./generated/user_pb.js";

const transport = createConnectTransport({
  baseUrl: runtimeConfig.public.apiBase,
});

const client = createClient(UserService, transport);
const response = await client.getUser({ id: "123" });
```

After:

```ts
import { useUserService } from "./generated/nuxt/index.js";

const api = useUserService({
  baseUrl: runtimeConfig.public.apiBase,
});

const { data, error } = await api.getUser({ id: "123" });
const { data: asyncUser } = await api.useGetUserAsyncData("user-123", {
  id: "123",
});
```

## Installation

```bash
pnpm install
```

## Commands

Build:

```bash
pnpm build
```

Test:

```bash
pnpm test
```

Lint:

```bash
pnpm lint
```

Generate from the included fixture:

```bash
pnpm build
pnpm generate:fixture
```

## Usage

Generate from a single file:

```bash
npx proto-to-nuxt generate \
  --proto ./fixtures/greeter.proto \
  --out ./proto-client \
  --baseUrl http://localhost:8080
```

Generate from a directory:

```bash
npx proto-to-nuxt generate \
  --proto ./proto \
  --include "**/*.proto" \
  --out ./proto-client \
  --baseUrl http://localhost:8080
```

Scaffold a config file:

```bash
npx proto-to-nuxt init
```

## Config

`proto-to-nuxt` supports `proto-to-nuxt.config.json`.

Example:

```json
{
  "proto": "./proto",
  "out": "./proto-client",
  "baseUrl": "http://localhost:8080",
  "include": "**/*.proto",
  "services": ["UserService"]
}
```

CLI flags override config file values.

## What Gets Generated

Example output tree:

```text
proto-client/
├── README.md
├── buf.gen.yaml
└── generated
    ├── nuxt
    │   ├── createGreeterServiceClient.ts
    │   ├── helpers.ts
    │   ├── index.ts
    │   ├── plugin.ts
    │   ├── transport.ts
    │   └── useGreeterService.ts
    └── proto
        └── greeter_pb.ts
```

The generated code is intentionally readable and editable. It is generated for humans, not only for machines.

## Example Generated API

```ts
const api = useUserService({ baseUrl });

const { data, error } = await api.getUser({ id: "123" });

const { data } = await api.useGetUserAsyncData("user-123", {
  id: "123",
});
```

## Nuxt Usage

Direct call:

```ts
import { useGreeterService } from "./generated/nuxt/index.js";

const api = useGreeterService({
  baseUrl: useRuntimeConfig().public.apiBase,
});

const { data, error } = await api.sayHello({ name: "Ada" });
```

With `useAsyncData()`:

```ts
import { useGreeterService } from "./generated/nuxt/index.js";

const api = useGreeterService({
  baseUrl: useRuntimeConfig().public.apiBase,
});

const { data } = await api.useSayHelloAsyncData("greeter-ada", {
  name: "Ada",
});
```

With shared clients:

```ts
import { createProtoToNuxtClients } from "./generated/nuxt/index.js";

const clients = createProtoToNuxtClients({
  baseUrl: useRuntimeConfig().public.apiBase,
});

const response = await clients.greeterService.sayHello({ name: "Ada" });
```

## Dry Run And Force Behavior

The generator compares file contents before writing.

- unchanged files are left untouched
- new files are created normally
- changed files require `--force`
- `--dry-run` shows what would be created or overwritten without writing

Typical output:

```text
✔ resolving proto
✔ parsing services
✔ generating wrappers
✔ generating types
✔ writing files
✔ done: created 8, overwritten 0, unchanged 2, skipped 0
```

In dry-run mode, writes are reported but not executed:

```text
[dry-run] would create /path/to/generated/nuxt/helpers.ts
[dry-run] would overwrite /path/to/generated/nuxt/useUserService.ts
[dry-run] unchanged /path/to/generated/proto/user_pb.ts
```

## Parser Behavior And Assumptions

`proto-to-nuxt` uses a pragmatic parser layer for service discovery.

It is designed to handle:

- multiple services in one file
- multiple proto files under one proto root
- package declarations
- comments between RPC methods
- RPC option blocks
- unary, client-streaming, server-streaming, and bidi-streaming methods

Current assumptions:

- input `.proto` files are local and valid
- service blocks are syntactically well-formed
- generation is focused on service discovery, not full protobuf semantic validation

Malformed service blocks fail with a clear parser error instead of being silently ignored.

## Integration Testing

The repository includes:

- parser tests for multi-service, comments, edge formatting, streaming, empty files, and malformed blocks
- config merge tests
- writer behavior tests for unchanged / overwrite / dry-run reporting
- snapshot tests for generated wrapper output
- end-to-end generation smoke tests
- TypeScript consumer smoke-checking against generated output

## Limitations

The free tier intentionally stays narrow:

- no auth interceptors
- no retry logic
- no caching layer
- no stale-while-revalidate logic
- no analytics or telemetry
- no billing or license validation
- no SaaS backend
- no remote template hosting

Streaming RPCs stay intentionally lightweight. Unary RPCs get the richer Nuxt DX.

## Playground / Demo

This repository is prepared for a future `/apps/playground` example app.

Recommended structure:

```text
apps/
  playground/
    app.vue
    nuxt.config.ts
    generated/
```

Example generation target for a future playground:

```bash
npx proto-to-nuxt generate \
  --proto ./fixtures/greeter.proto \
  --out ./apps/playground/generated \
  --baseUrl http://localhost:8080 \
  --force
```

The generator already supports clean output into any target directory, so demo integration can stay separate from the core CLI.

## Roadmap

- example playground app under `/apps/playground`
- more nested proto import fixtures
- better multi-package import ergonomics
- optional Nuxt module integration helpers

## Development

```bash
pnpm install
pnpm build
pnpm lint
pnpm test
```
