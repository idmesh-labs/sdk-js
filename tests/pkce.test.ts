import { describe, expect, it } from 'vitest'
import { challengeFor, newPkce } from '../src/index'

describe('PKCE', () => {
  it('matches the RFC 7636 S256 vector', async () => {
    const challenge = await challengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')
    expect(challenge).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM')
  })

  it('generates a 43-char verifier with a matching challenge', async () => {
    const pkce = await newPkce()
    expect(pkce.verifier).toHaveLength(43)
    expect(pkce.challenge).toBe(await challengeFor(pkce.verifier))
  })

  it('generates unique verifiers', async () => {
    const [a, b] = await Promise.all([newPkce(), newPkce()])
    expect(a.verifier).not.toBe(b.verifier)
  })
})
