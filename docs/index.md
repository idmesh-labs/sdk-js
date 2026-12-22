# sdk-js documentation

The TypeScript SDK for Node, Deno and browser systems integrating with an
idmesh authority. No runtime dependencies; WebCrypto for Ed25519 and SHA-256.

- [API reference](api.md) - every exported type and function
- [Repository README](https://github.com/idmesh-labs/sdk-js/blob/main/README.md) -
  install, quick start, API table
- [`src/index.ts`](https://github.com/idmesh-labs/sdk-js/blob/main/src/index.ts) -
  public exports
- [`src/client.ts`](https://github.com/idmesh-labs/sdk-js/blob/main/src/client.ts) -
  `Client`: discovery, PKCE login, token calls, userinfo, `verifyToken`
- [`src/jwt.ts`](https://github.com/idmesh-labs/sdk-js/blob/main/src/jwt.ts) -
  decode, EdDSA verification, claim validation
- [`src/jwks.ts`](https://github.com/idmesh-labs/sdk-js/blob/main/src/jwks.ts) -
  JWK/JWKS parsing and key import
- [`src/pkce.ts`](https://github.com/idmesh-labs/sdk-js/blob/main/src/pkce.ts) -
  verifier and S256 challenge
- [`src/federation.ts`](https://github.com/idmesh-labs/sdk-js/blob/main/src/federation.ts) -
  federation client
- [`src/transport.ts`](https://github.com/idmesh-labs/sdk-js/blob/main/src/transport.ts) -
  `HttpTransport`, fetch transport
- [`src/testing/mock.ts`](https://github.com/idmesh-labs/sdk-js/blob/main/src/testing/mock.ts) -
  `MockTransport`

## Tests

`npm test` (vitest) - PKCE, JWT cases, client calls, federation and the shared
conformance corpus. `npm run typecheck` checks the source and the tests.

## Family

[spec](https://idmesh-labs.github.io/spec/) ·
[authority](https://idmesh-labs.github.io/authority/) ·
Docs: [idmesh](https://idmesh-labs.github.io/idmesh/).
