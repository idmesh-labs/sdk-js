import { base64urlEncode, textEncode } from './base64url'

/** A PKCE proof key pair (RFC 7636). The verifier stays in the session. */
export interface Pkce {
  verifier: string
  challenge: string
}

export function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return bytes
}

/** S256 challenge: BASE64URL(SHA256(ASCII(verifier))) without padding. */
export async function challengeFor(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', textEncode(verifier) as BufferSource)
  return base64urlEncode(new Uint8Array(digest))
}

/** Generates a random 256-bit verifier and its challenge. */
export async function newPkce(): Promise<Pkce> {
  const verifier = base64urlEncode(randomBytes(32))
  return { verifier, challenge: await challengeFor(verifier) }
}
