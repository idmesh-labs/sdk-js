# idmesh-sdk-js

The JavaScript/TypeScript SDK for integrating Node, Deno and browser systems
with an idmesh authority.

**Status: Phase 1 skeleton.** Configuration and URL helpers only.

## Layout

```
src/index.ts    the SDK (Client, Config, VERSION)
tsconfig.json
package.json
```

## Build

```sh
npm install
npm run build      # dist/index.js + dist/index.d.ts
npm run typecheck
```

## Example

```ts
import { Client } from '@idmesh/sdk'

const idmesh = new Client({
  authorityUrl: 'http://10.20.30.40:8080',
  clientId: 'portal',
  redirectUri: 'http://localhost:3000/callback',
})

console.log(idmesh.authorizeUrl('state-123'))
```

## Documentation

- [SDK integration](../docs/sdk-integration.md)
- [Protocol](../docs/protocol.md)
- OpenAPI contract: [idmesh-spec](../idmesh-spec/openapi)
