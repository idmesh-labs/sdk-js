import { base64urlDecode, textDecode, textEncode } from './base64url'
import { importSigningKey, Jwks } from './jwks'

/** The only JWT algorithm accepted by idmesh. */
export const EDDSA = 'EdDSA'

export interface JwtHeader {
  alg: string
  typ: string
  kid: string
}

/** Claims issued by idmesh authorities. `aud` is a single string. */
export interface TokenClaims {
  iss: string
  sub: string
  aud: string
  exp: number
  iat: number
  nbf: number
  jti: string
  nonce: string
  acr: string
  amr: string[]
  link: string[]
  avatar?: string
  additional?: Record<string, unknown>
}

/** Returns the display name from a token's additional claims, if present. */
export function tokenClaimName(claims: TokenClaims): string {
  const name = claims.additional?.name
  return typeof name === 'string' ? name : ''
}

/** A parsed but not yet verified token. Never trust it before verifyJwt. */
export interface DecodedJwt {
  header: JwtHeader
  claims: TokenClaims
  signingInput: string
  signature: Uint8Array
}

export interface VerifyOptions {
  issuer?: string
  audience?: string
  now?: number
  clockSkewSeconds?: number
  requireExp?: boolean
  nonce?: string
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function asNumber(value: unknown): number {
  return typeof value === 'number' ? value : 0
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

function parseJsonObject(segment: string, what: string): Record<string, unknown> {
  let parsed: unknown
  try {
    parsed = JSON.parse(textDecode(base64urlDecode(segment)))
  } catch {
    throw new Error(`idmesh: malformed JWT ${what}`)
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`idmesh: malformed JWT ${what}`)
  }
  return parsed as Record<string, unknown>
}

/** Splits and decodes a compact JWS without verifying it. */
export function decodeJwt(token: string): DecodedJwt {
  const parts = token.split('.')
  if (parts.length !== 3 || parts.some((part) => part === '')) {
    throw new Error('idmesh: malformed JWT')
  }
  const [headerPart, payloadPart, signaturePart] = parts
  if (!headerPart || !payloadPart || !signaturePart) {
    throw new Error('idmesh: malformed JWT')
  }
  const headerRaw = parseJsonObject(headerPart, 'header')
  const claimsRaw = parseJsonObject(payloadPart, 'payload')
  return {
    header: {
      alg: asString(headerRaw.alg),
      typ: asString(headerRaw.typ),
      kid: asString(headerRaw.kid),
    },
    claims: {
      iss: asString(claimsRaw.iss),
      sub: asString(claimsRaw.sub),
      // An array audience is not an idmesh token; it becomes empty and is
      // rejected by validation when an audience is expected.
      aud: asString(claimsRaw.aud),
      exp: asNumber(claimsRaw.exp),
      iat: asNumber(claimsRaw.iat),
      nbf: asNumber(claimsRaw.nbf),
      jti: asString(claimsRaw.jti),
      nonce: asString(claimsRaw.nonce),
      acr: asString(claimsRaw.acr),
      amr: asStringArray(claimsRaw.amr),
      link: asStringArray(claimsRaw.link),
      avatar: asString(claimsRaw.avatar),
      additional:
        typeof claimsRaw.additional === 'object' && claimsRaw.additional !== null && !Array.isArray(claimsRaw.additional)
          ? (claimsRaw.additional as Record<string, unknown>)
          : undefined,
    },
    signingInput: `${headerPart}.${payloadPart}`,
    signature: base64urlDecode(signaturePart),
  }
}

/** Verifies the EdDSA signature against the JWKS and validates the claims. */
export async function verifyJwt(token: string, jwks: Jwks, opts: VerifyOptions = {}): Promise<TokenClaims> {
  const decoded = decodeJwt(token)
  if (decoded.header.alg !== EDDSA) {
    throw new Error(`idmesh: unsupported JWT algorithm "${decoded.header.alg}"`)
  }
  const key = await importSigningKey(jwks, decoded.header.kid)
  const valid = await crypto.subtle.verify(
    'Ed25519',
    key,
    decoded.signature as BufferSource,
    textEncode(decoded.signingInput) as BufferSource,
  )
  if (!valid) {
    throw new Error('idmesh: invalid JWT signature')
  }
  validateClaims(decoded.claims, opts)
  return decoded.claims
}

/** Checks issuer, audience, expiry, not-before, issued-at and nonce. */
export function validateClaims(claims: TokenClaims, opts: VerifyOptions = {}): void {
  const now = opts.now ?? Math.floor(Date.now() / 1000)
  const skew = opts.clockSkewSeconds ?? 300
  if (opts.issuer && claims.iss !== opts.issuer) {
    throw new Error(`idmesh: invalid issuer "${claims.iss}"`)
  }
  if (opts.audience && claims.aud !== opts.audience) {
    throw new Error(`idmesh: invalid audience "${claims.aud}"`)
  }
  if ((opts.requireExp ?? true) && claims.exp === 0) {
    throw new Error('idmesh: missing exp claim')
  }
  if (claims.exp !== 0 && now > claims.exp + skew) {
    throw new Error('idmesh: token expired')
  }
  if (claims.nbf !== 0 && now + skew < claims.nbf) {
    throw new Error('idmesh: token not yet valid')
  }
  if (claims.iat !== 0 && claims.iat > now + skew) {
    throw new Error('idmesh: token issued in the future')
  }
  if (opts.nonce && claims.nonce !== opts.nonce) {
    throw new Error('idmesh: invalid nonce')
  }
}

/** Extracts a bearer token from an Authorization header. */
export function authorizationBearer(header: string): string | null {
  const value = header.trim()
  if (value.length < 8 || !value.slice(0, 7).toLowerCase().startsWith('bearer ')) {
    return null
  }
  const token = value.slice(7).trim()
  return token === '' ? null : token
}
