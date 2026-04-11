# proto-to-nuxt

Generate Nuxt-ready gRPC clients from local `.proto` files in seconds.

`proto-to-nuxt` is a local-first CLI for teams using Buf, Connect-ES, and Protobuf-ES who want a frontend-friendly layer for Nuxt 3 and Vue 3 without building their own wrapper stack by hand.

## Problem

gRPC frontend integration is still more painful than it should be.

You usually need to:

- wire Buf or `protoc-gen-es` generation yourself
- discover service descriptors and import paths
- create typed Connect clients
- hand-write Vue composables for unary RPCs
- repeat the same error handling and `useAsyncData()` glue in every project

## Solution

`proto-to-nuxt` generates a clean client layer on top of modern Connect and Protobuf tooling:

- Protobuf-ES artifacts in `generated/proto/`
- typed client factories in `generated/nuxt/`
- Nuxt composables with `{ data, error }` wrappers
- `useAsyncData()` helpers per unary RPC
- optional Nuxt plugin helper for shared clients

Everything runs locally on the developer machine. No telemetry, no SaaS backend, no auth or license logic.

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

## Install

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

## Output

The generator writes:

- `generated/proto/` with `protoc-gen-es` output
- `generated/nuxt/transport.ts` with a shared Connect transport helper
- `generated/nuxt/create<ServiceName>Client.ts` for typed client factories
- `generated/nuxt/use<ServiceName>.ts` for Nuxt/Vue-friendly wrappers
- `generated/nuxt/plugin.ts` for an optional shared-client plugin helper
- `generated/nuxt/index.ts` as a barrel
- `README.md` inside the output folder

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

const runtimeConfig = useRuntimeConfig();
const api = useGreeterService({
  baseUrl: runtimeConfig.public.apiBase,
});

const { data, error } = await api.sayHello({ name: "Ada" });
```

With `useAsyncData()`:

```ts
import { useGreeterService } from "./generated/nuxt/index.js";

const api = useGreeterService({
  baseUrl: useRuntimeConfig().public.apiBase,
});

const { data, error } = await api.useSayHelloAsyncData("greeter-ada", {
  name: "Ada",
});
```

Optional plugin helper:

```ts
import { createProtoToNuxtClients } from "./generated/nuxt/index.js";

const clients = createProtoToNuxtClients({
  baseUrl: useRuntimeConfig().public.apiBase,
});

const response = await clients.greeterService.sayHello({ name: "Ada" });
```

## CLI Experience

The CLI prints a simple step-by-step pipeline:

- `✔ resolving proto`
- `✔ parsing services`
- `✔ generating wrappers`
- `✔ generating types`
- `✔ writing files`
- `✔ done: created X, updated Y, unchanged Z`

It respects:

- `--force` to allow overwriting changed generated files
- `--dry-run` to preview writes
- content comparison so unchanged files are not rewritten

## Limitations

The free tier intentionally stays narrow:

- no auth interceptors
- no retries or caching
- no stale-while-revalidate layer
- no SaaS backend
- no telemetry
- no billing or license validation
- no remote template hosting

Streaming RPCs are generated as thin wrappers. Unary RPCs get the richer Nuxt DX.

## Roadmap

- more fixture coverage for nested proto layouts
- optional generation presets for Nuxt module integration
- better multi-package proto import ergonomics
- additional generated helper types for advanced Connect call options

## Development

Install dependencies:

```bash
pnpm install
```

Build:

```bash
pnpm build
```

Run tests:

```bash
pnpm test
```

Lint:

```bash
pnpm lint
```
