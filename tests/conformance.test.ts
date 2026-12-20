import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { verifyJwt, type Jwks, type VerifyOptions } from '../src/index'

interface Vector {
  name: string
  token: string
  expect: { valid: boolean; error?: string }
}

interface Corpus {
  issuer: string
  audience: string
  now: number
  jwks: Jwks
  vectors: Vector[]
}

const corpus = JSON.parse(
  readFileSync(new URL('./vectors/token-validation.json', import.meta.url), 'utf8'),
) as Corpus

describe('conformance vectors', () => {
  const options: VerifyOptions = {
    issuer: corpus.issuer,
    audience: corpus.audience,
    now: corpus.now,
  }
  for (const vector of corpus.vectors) {
    it(vector.name, async () => {
      if (vector.expect.valid) {
        const claims = await verifyJwt(vector.token, corpus.jwks, options)
        expect(claims.iss).toBe(corpus.issuer)
      } else {
        await expect(verifyJwt(vector.token, corpus.jwks, options)).rejects.toThrow(
          vector.expect.error!,
        )
      }
    })
  }
})
