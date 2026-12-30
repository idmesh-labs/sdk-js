# API reference

Everything is exported from `@idmesh/sdk`; `MockTransport` is available from
`@idmesh/sdk/testing`.

## Configuration and client

```ts
interface Config {
  authorityUrl: string
  clientId: string
  clientSecret?: string
  redirectUri: string
  scopes?: string[]          // default ['openid', 'profile']
  timeoutMs?: number         // default 15000
  clockSkewSeconds?: number  // default 300
}
```

| Member | Returns |
| --- | --- |
| `new Client(config, transport?)` | Validates the config; default `FetchTransport` |
| `client.endpoint(path)` | Base URL + path |
| `client.discoveryUrl()` | `/.well-known/identity-node.json` |
| `client.discovery()` | `Promise<NodeMetadata>` |
| `client.beginLogin()` | `Promise<LoginRequest>` (`url`, `state`, `verifier`, `challenge`) |
| `client.exchangeCode(code, verifier)` | `Promise<TokenSet>` |
| `client.refresh(refreshToken)` | `Promise<TokenSet>` |
| `client.revoke(token)` | `Promise<void>` |
| `client.userinfo(accessToken)` | `Promise<UserInfo>` |
| `client.fetchJwks()` | `Promise<Jwks>` |
| `client.verifyToken(token, opts?)` | `Promise<TokenClaims>` (issuer auto-detected) |

Types: `ResolvedConfig`, `NodeMetadata`, `TokenSet`, `UserInfo`, `LoginRequest`.

`UserInfo` includes `avatar?: string` and `additional?: AdditionalUserData`
(user-defined JSON object with predefined `name` and `avatar` keys). Use
`userInfoName(info)` and `userInfoAvatar(info)` to read the display name and
avatar from `additional` with fallback to flat claims.

## Transport

```ts
interface HttpTransport {
  get(url: string, headers: Record<string, string>): Promise<HttpResponse>
  post(url: string, headers: Record<string, string>, body: string): Promise<HttpResponse>
}
```

`HttpResponse{status, body}` · `FetchTransport(timeoutMs)` ·
`encodeQuery(params)` · `checkResponse(response)` (throws `ApiError`).

## PKCE and JWT

| Function | Returns |
| --- | --- |
| `newPkce()` | `Promise<Pkce>` |
| `challengeFor(verifier)` | `Promise<string>` |
| `decodeJwt(token)` | `DecodedJwt` (unverified) |
| `verifyJwt(token, jwks, opts?)` | `Promise<TokenClaims>` |
| `validateClaims(claims, opts?)` | `void` (throws) |
| `authorizationBearer(header)` | `string \| null` |

`VerifyOptions{issuer, audience, now, clockSkewSeconds, requireExp, nonce}`.
`TokenClaims{iss, sub, aud, exp, iat, nbf, jti, nonce, acr, amr, link, avatar?, additional?}`
and `tokenClaimName(claims)` for `additional.name`.

## JWKS

```ts
parseJwks(body): Jwks
importSigningKey(jwks, kid?): Promise<CryptoKey>
```

`Jwk{kty, crv, x, kid, alg, use}`.

## Federation

```ts
new FederationClient(config, transport?)
```

| Method | Returns |
| --- | --- |
| `pullEvents(since?, limit?)` | `Promise<EventPage>` |
| `pullRevocations()` | `Promise<string>` |
| `fetchKeys()` | `Promise<NodeKeys>` |
| `listLinks(fqid)` | `Promise<Link[]>` |

`FederationConfig{authorityUrl, nodeId, peerToken, timeoutMs}` ·
`FederationEvent{seq, prev, type, issuer, iat, payload, sig}`.

## Errors

`ApiError extends Error` with `status`, `code` and `description`.

## Utilities

`base64urlEncode`, `base64urlDecode`, `textEncode`, `textDecode`,
`resolveConfig`, `validateConfig`, `randomBytes`, `VERSION`.
