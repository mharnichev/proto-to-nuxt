# proto-to-nuxt

`proto-to-nuxt` is a local-first CLI that turns `.proto` files into a Nuxt 3 / Vue 3 friendly client layer on top of Connect-ES and Protobuf-ES.

The free tier in this repository is intentionally small:

- local generation only
- no telemetry
- no auth or license checks
- no SaaS backend
- no retries, caching, or paid logic

## Install

```bash
pnpm install
```

## Build

```bash
pnpm build
```

## Test

```bash
pnpm test
```

## Generate From The Included Fixture

```bash
pnpm build
pnpm generate:fixture
```

## CLI

```bash
npx proto-to-nuxt generate --proto ./proto --out ./proto-client --baseUrl http://localhost:8080
```

Optional config scaffold:

```bash
npx proto-to-nuxt init
```

The generator writes:

- `generated/proto/` for Buf + Protobuf-ES output
- `generated/nuxt/` for service factories and Nuxt composables
- `README.md` in the chosen output directory

## Assumptions

- users provide valid local `.proto` files and imports
- unary RPCs get `{ data, error }` wrappers and `useAsyncData` helpers
- streaming RPCs are exposed as light passthrough helpers without extra caching or retry behavior
- when no output directory is provided, the CLI uses `./proto-to-nuxt-output`

