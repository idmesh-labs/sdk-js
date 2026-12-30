/**
 * idmesh SDK for JavaScript and TypeScript systems.
 *
 * - `Client` handles login, token calls, discovery and token verification.
 * - `FederationClient` handles peer-authenticated federation reads.
 * - `MockTransport` (from `./testing/mock`) makes tests network-free.
 */
export const VERSION = '0.1.0'

export { base64urlDecode, base64urlEncode, textDecode, textEncode } from './base64url'
export { ApiError } from './errors'
export { type Config, type ResolvedConfig, resolveConfig, validateConfig } from './config'
export {
  FetchTransport,
  type HttpTransport,
  type HttpResponse,
  encodeQuery,
  checkResponse,
} from './transport'
export { type Pkce, newPkce, challengeFor, randomBytes } from './pkce'
export { type Jwk, type Jwks, parseJwks, importSigningKey } from './jwks'
export {
  EDDSA,
  type JwtHeader,
  type TokenClaims,
  tokenClaimName,
  type DecodedJwt,
  type VerifyOptions,
  decodeJwt,
  verifyJwt,
  validateClaims,
  authorizationBearer,
} from './jwt'
export {
  Client,
  type NodeMetadata,
  type TokenSet,
  type UserInfo,
  type AdditionalUserData,
  userInfoName,
  userInfoAvatar,
  type LoginRequest,
} from './client'
export {
  FederationClient,
  type FederationConfig,
  type FederationEvent,
  type EventPage,
  type Link,
  type NodeKeys,
} from './federation'
