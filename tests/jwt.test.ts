import { describe, expect, it } from 'vitest'
import {
  base64urlEncode,
  decodeJwt,
  textEncode,
  validateClaims,
  verifyJwt,
  type TokenClaims,
} from '../src/index'
import { makeKeys, signToken } from './helpers'

const baseClaims = '{"iss":"idm:s1.corp","sub":"alice@s1.corp","aud":"s2.corp","exp":2000,"iat":1000}'

describe('JWT', () => {
  it('verifies a valid token', async () => {
    const keys = await makeKeys()
    const token = await signToken(keys.privateKey, 'k1', baseClaims)
    const claims = await verifyJwt(token, keys.jwks, {
      issuer: 'idm:s1.corp',
      audience: 's2.corp',
      now: 1500,
    })
    expect(claims.sub).toBe('alice@s1.corp')
  })

  it('decodes header and claims without verifying', async () => {
    const keys = await makeKeys()
    const token = await signToken(keys.privateKey, 'k1', '{"sub":"x","amr":["pwd","otp"]}')
    const decoded = decodeJwt(token)
    expect(decoded.header.alg).toBe('EdDSA')
    expect(decoded.header.kid).toBe('k1')
    expect(decoded.claims.sub).toBe('x')
    expect(decoded.claims.amr).toEqual(['pwd', 'otp'])
  })

  it('rejects an expired token', async () => {
    const keys = await makeKeys()
    const token = await signToken(keys.privateKey, 'k1', '{"exp":1000}')
    await expect(verifyJwt(token, keys.jwks, { now: 2000, clockSkewSeconds: 0 })).rejects.toThrow(
      'expired',
    )
  })

  it('rejects a wrong audience', async () => {
    const keys = await makeKeys()
    const token = await signToken(keys.privateKey, 'k1', baseClaims)
    await expect(verifyJwt(token, keys.jwks, { audience: 'other', now: 1500 })).rejects.toThrow(
      'audience',
    )
  })

  it('rejects a wrong issuer', async () => {
    const keys = await makeKeys()
    const token = await signToken(keys.privateKey, 'k1', baseClaims)
    await expect(verifyJwt(token, keys.jwks, { issuer: 'idm:evil', now: 1500 })).rejects.toThrow(
      'issuer',
    )
  })

  it('rejects a tampered payload', async () => {
    const keys = await makeKeys()
    const token = await signToken(keys.privateKey, 'k1', baseClaims)
    const [header, , signature] = token.split('.')
    const otherPayload = base64urlEncode(
      textEncode('{"iss":"idm:s1.corp","sub":"mallory","aud":"s2.corp","exp":2000}'),
    )
    await expect(
      verifyJwt(`${header}.${otherPayload}.${signature}`, keys.jwks, { now: 1500 }),
    ).rejects.toThrow('signature')
  })

  it('rejects an unknown kid', async () => {
    const keys = await makeKeys()
    const token = await signToken(keys.privateKey, 'other', baseClaims)
    await expect(verifyJwt(token, keys.jwks, { now: 1500 })).rejects.toThrow('no signing key')
  })

  it('rejects unsupported algorithms', async () => {
    const header = base64urlEncode(textEncode('{"alg":"HS256"}'))
    const payload = base64urlEncode(textEncode('{"iss":"idm:s1.corp"}'))
    await expect(verifyJwt(`${header}.${payload}.c2ln`, { keys: [] })).rejects.toThrow(
      'unsupported',
    )
  })

  it('rejects a malformed token', () => {
    expect(() => decodeJwt('not-a-jwt')).toThrow('malformed')
  })

  it('validates nbf and nonce', () => {
    const claims: TokenClaims = {
      iss: 'idm:s1.corp',
      sub: '',
      aud: 's2.corp',
      exp: 2000,
      iat: 0,
      nbf: 1800,
      jti: '',
      nonce: 'n-1',
      acr: '',
      amr: [],
      link: [],
    }
    expect(() => validateClaims(claims, { now: 1500, clockSkewSeconds: 0 })).toThrow('not yet valid')
    expect(() => validateClaims(claims, { now: 1900, nonce: 'wrong' })).toThrow('nonce')
    expect(() => validateClaims(claims, { now: 1900, nonce: 'n-1' })).not.toThrow()
  })
})
