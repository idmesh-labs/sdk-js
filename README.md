# idmesh-sdk-js

The JavaScript/TypeScript SDK for integrating Node, Deno and browser systems
with an idmesh authority: login, token verification, federation helpers and a
test transport. No runtime dependencies; Ed25519 and SHA-256 come from
WebCrypto.

## Layout

```
src/
  index.ts        public exports
  config.ts       Config, defaults, validation
  client.ts       Client: discovery, PKCE login, token calls, userinfo, verify
  pkce.ts         RFC 7636 verifier and S256 challenge
  jwt.ts          JWT decode, EdDSA verification, claim validation
  jwks.ts         JWK/JWKS parsing and Ed25519 key import
  federation.ts   peer-authenticated federation client
  transport.ts    HttpTransport, fetch transport, query/error helpers
  errors.ts       ApiError
  testing/mock.ts MockTransport for tests
tests/            vitest suites
```

## Install and build

```sh
npm install
npm run build       # dist/index.js + dist/index.d.ts
npm run typecheck   # source and tests
npm test            # vitest
```

## Quick start

```ts
import { Client } from '@idmesh/sdk'

const idmesh = new Client({
  authorityUrl: 'http://10.20.30.40:8080',
  clientId: 'shop',
  redirectUri: 'http://shop.corp/callback',
})

// 1. Redirect the browser; keep state + verifier in the session.
const login = await idmesh.beginLogin()
console.log(login.url, login.state, login.verifier)

// 2. In the callback:
const tokens = await idmesh.exchangeCode(code, verifier)

// 3. Verify against the authority JWKS.
const claims = await idmesh.verifyToken(tokens.access_token, { audience: 'shop' })
console.log(claims.sub)
```

## API

### `Config`

| Field | Default | Meaning |
| --- | --- | --- |
| `authorityUrl` | required | `http://10.20.30.40:8080`, `https://...`, trailing slashes stripped |
| `clientId` | required | Registered relying system |
| `clientSecret` | `''` | Optional for confidential clients |
| `redirectUri` | required | Exact registered callback |
| `scopes` | `['openid', 'profile']` | Requested scopes |
| `timeoutMs` | `15000` | HTTP abort timeout |
| `clockSkewSeconds` | `300` | Claim validation skew |

### `Client`

| Method | Description |
| --- | --- |
| `new Client(config, transport?)` | Default transport: `FetchTransport` |
| `discoveryUrl()` | Node metadata endpoint |
| `discovery()` | Fetch and decode node metadata |
| `beginLogin()` | PKCE authorization request (URL, state, verifier) |
| `exchangeCode(code, verifier)` | Redeem the code |
| `refresh(refreshToken)` | Rotate a token set |
| `revoke(token)` | RFC 7009 revocation |
| `userinfo(accessToken)` | UserInfo claims including `additional`, `avatar`, `userInfoName()` |
| `fetchJwks()` | Download public keys |
| `verifyToken(token, opts)` | Verify signature and claims (issuer auto-detected) |

### Token verification

`decodeJwt` parses without verifying. `verifyJwt` requires an `EdDSA` header,
checks the signature against the JWKS key selected by `kid`, then validates:

- `iss` equals the expected issuer,
- `aud` equals the expected audience (single string in idmesh tokens),
- `exp` present (by default) and not expired beyond the clock skew,
- `nbf` and `iat` within the skew,
- `nonce` when requested.

`alg: none`, HS256 and unknown `kid` values are rejected.

### Federation

```ts
import { FederationClient } from '@idmesh/sdk'

const fed = new FederationClient({
  authorityUrl: 'http://10.20.30.41:8080',
  nodeId: 'idm:s2.corp',
  peerToken: 'idmp_...',
})

const page = await fed.pullEvents(0, 100)
const links = await fed.listLinks('alice@s1.corp')
const keys = await fed.fetchKeys()
const bundle = await fed.pullRevocations()
```

Push signing lives in the authority, which owns the node key; the SDK provides
the authenticated pull side and the types for events, links and keys.

### Errors

Non-2xx responses throw `ApiError` with `status`, `code` and `description`.

## Testing

`MockTransport` serves canned responses keyed by `"METHOD url"`, so tests never
touch the network:

```ts
import { Client } from '@idmesh/sdk'
import { MockTransport } from '@idmesh/sdk/testing'

const transport = new MockTransport({
  'GET http://auth.local/oauth/jwks.json': { status: 200, body: '{"keys":[]}' },
})
const client = new Client(config, transport)
```

## Security notes

- Keep `state` and the PKCE verifier server-side per login attempt.
- Always verify tokens (never trust `decodeJwt` alone) before using claims.
- Compare `aud` with your own client id and check `acr`/`amr` for MFA policy.
- Use TLS or a trusted VPN between the host system and the authority; signed
  federation messages stay verifiable either way.

## Documentation

- [SDK integration](../docs/sdk-integration.md)
- [Protocol](../docs/protocol.md)
- OpenAPI contract: [idmesh-spec](../idmesh-spec/openapi)
