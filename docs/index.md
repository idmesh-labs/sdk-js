# sdk-js documentation

The TypeScript SDK for Node, Deno and browser systems integrating with an
idmesh authority. No runtime dependencies; WebCrypto for Ed25519 and SHA-256.

## Start here

- [README](../README.md) - install, quick start, API table
- [`src/index.ts`](../src/index.ts) - public exports
- [`src/client.ts`](../src/client.ts) - `Client`: discovery, PKCE login, token
  calls, userinfo, `verifyToken`
- [`src/jwt.ts`](../src/jwt.ts) - decode, EdDSA verification, claim validation
- [`src/jwks.ts`](../src/jwks.ts) - JWK/JWKS parsing and key import
- [`src/pkce.ts`](../src/pkce.ts) - verifier and S256 challenge
- [`src/federation.ts`](../src/federation.ts) - federation client
- [`src/transport.ts`](../src/transport.ts) - `HttpTransport`, fetch transport
- [`src/testing/mock.ts`](../src/testing/mock.ts) - `MockTransport`

## Tests

`npm test` (vitest) - PKCE, JWT cases, client calls, federation and the shared
conformance corpus. `npm run typecheck` checks the source and the tests.

## Family

[spec](https://github.com/idmesh-labs/spec) ·
[authority](https://github.com/idmesh-labs/authority) ·
Docs: [idmesh](https://github.com/idmesh-labs/idmesh).
