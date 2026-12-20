import { base64urlDecode } from './base64url'

/** One JSON Web Key. idmesh uses OKP/Ed25519 for signing. */
export interface Jwk {
  kty?: string
  crv?: string
  x?: string
  kid?: string
  alg?: string
  use?: string
}

/** A JSON Web Key Set as served at /oauth/jwks.json. */
export interface Jwks {
  keys: Jwk[]
}

export function parseJwks(body: string): Jwks {
  const parsed = JSON.parse(body) as { keys?: Jwk[] }
  return { keys: Array.isArray(parsed.keys) ? parsed.keys : [] }
}

/**
 * Imports the Ed25519 verification key for a key id.
 * An empty kid selects the first Ed25519 signing key.
 */
export async function importSigningKey(jwks: Jwks, kid = ''): Promise<CryptoKey> {
  for (const key of jwks.keys) {
    if (key.kty !== 'OKP' || key.crv !== 'Ed25519') continue
    if (key.use && key.use !== 'sig') continue
    if (kid && key.kid !== kid) continue
    if (!key.x) throw new Error('idmesh: JWK is missing x')
    const raw = base64urlDecode(key.x)
    if (raw.length !== 32) {
      throw new Error(`idmesh: invalid Ed25519 key length ${raw.length}`)
    }
    return crypto.subtle.importKey('raw', raw as BufferSource, { name: 'Ed25519' }, false, ['verify'])
  }
  if (kid) throw new Error(`idmesh: no signing key for kid "${kid}"`)
  throw new Error('idmesh: no Ed25519 signing key in JWKS')
}
