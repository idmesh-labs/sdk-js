import { base64urlEncode, textEncode, type Jwks } from '../src/index'

export interface TestKeys {
  privateKey: CryptoKey
  jwks: Jwks
}

/** Generates an Ed25519 key pair and the matching JWKS document. */
export async function makeKeys(kid = 'k1'): Promise<TestKeys> {
  const pair = (await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify'])) as CryptoKeyPair
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))
  return {
    privateKey: pair.privateKey,
    jwks: {
      keys: [{ kty: 'OKP', crv: 'Ed25519', kid, use: 'sig', x: base64urlEncode(raw) }],
    },
  }
}

/** Builds a compact JWS with the given claims JSON. */
export async function signToken(privateKey: CryptoKey, kid: string, claims: string): Promise<string> {
  const header = base64urlEncode(textEncode(JSON.stringify({ alg: 'EdDSA', typ: 'JWT', kid })))
  const payload = base64urlEncode(textEncode(claims))
  const input = `${header}.${payload}`
  const signature = await crypto.subtle.sign('Ed25519', privateKey, textEncode(input) as BufferSource)
  return `${input}.${base64urlEncode(new Uint8Array(signature))}`
}
