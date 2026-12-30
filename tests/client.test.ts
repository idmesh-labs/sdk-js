import { describe, expect, it } from 'vitest'
import { ApiError, Client, encodeQuery, userInfoName, userInfoAvatar, tokenClaimName, type Config } from '../src/index'
import { MockTransport } from '../src/testing/mock'
import { makeKeys, signToken } from './helpers'

const auth = 'http://auth.local'
const config: Config = {
  authorityUrl: auth,
  clientId: 'shop',
  redirectUri: 'http://shop/cb',
}

describe('Client', () => {
  it('validates its configuration', () => {
    expect(() => new Client({ ...config, authorityUrl: '' })).toThrow('authorityUrl')
    expect(() => new Client({ ...config, authorityUrl: 'ftp://x' })).toThrow('http://')
    expect(() => new Client({ ...config, clientId: '' })).toThrow('clientId')
  })

  it('builds a PKCE login URL', async () => {
    const request = await new Client(config).beginLogin()
    expect(request.url.startsWith(`${auth}/oauth/authorize?`)).toBe(true)
    expect(request.url).toContain('code_challenge_method=S256')
    expect(request.url).toContain(`code_challenge=${request.challenge}`)
    expect(request.url).toContain(`state=${request.state}`)
    expect(request.verifier).toHaveLength(43)
  })

  it('discovers node metadata', async () => {
    const transport = new MockTransport({
      [`GET ${auth}/.well-known/identity-node.json`]: {
        status: 200,
        body: JSON.stringify({
          node_id: 'idm:s1.corp',
          display_name: 'S1',
          keys: [],
          endpoints: { token: `${auth}/oauth/token` },
        }),
      },
    })
    const metadata = await new Client(config, transport).discovery()
    expect(metadata.node_id).toBe('idm:s1.corp')
    expect(metadata.endpoints['token']).toBe(`${auth}/oauth/token`)
  })

  it('exchanges a code', async () => {
    const transport = new MockTransport({
      [`POST ${auth}/oauth/token`]: {
        status: 200,
        body: JSON.stringify({
          access_token: 'at-1',
          token_type: 'Bearer',
          expires_in: 600,
          refresh_token: 'rt-1',
        }),
      },
    })
    const tokens = await new Client(config, transport).exchangeCode('code-1', 'verifier-1')
    expect(tokens.access_token).toBe('at-1')
    expect(tokens.expires_in).toBe(600)
    expect(tokens.refresh_token).toBe('rt-1')
  })

  it('surfaces OAuth errors as ApiError', async () => {
    const transport = new MockTransport({
      [`POST ${auth}/oauth/token`]: {
        status: 400,
        body: JSON.stringify({ error: 'invalid_grant', error_description: 'code expired' }),
      },
    })
    const error = await new Client(config, transport).exchangeCode('c', 'v').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 400, code: 'invalid_grant' })
    expect((error as ApiError).message).toContain('code expired')
  })

  it('fetches userinfo', async () => {
    const transport = new MockTransport({
      [`GET ${auth}/userinfo`]: {
        status: 200,
        body: JSON.stringify({ sub: 'alice@s1.corp', email: 'alice@corp.local', email_verified: true }),
      },
    })
    const info = await new Client(config, transport).userinfo('at-1')
    expect(info.sub).toBe('alice@s1.corp')
    expect(info.email_verified).toBe(true)
  })

  it('exposes additional user data from userinfo and tokens', async () => {
    const transport = new MockTransport({
      [`GET ${auth}/userinfo`]: {
        status: 200,
        body: JSON.stringify({
          sub: 'alice@s1.corp',
          email: 'alice@corp.local',
          email_verified: true,
          avatar: 'https://img.local/a.png',
          additional: { name: 'Alice Smith', avatar: 'https://img.local/a.png', department: 'sales' },
        }),
      },
    })
    const info = await new Client(config, transport).userinfo('at-1')
    expect(userInfoName(info)).toBe('Alice Smith')
    expect(userInfoAvatar(info)).toBe('https://img.local/a.png')
    expect(info.additional?.department).toBe('sales')
    expect(tokenClaimName({ additional: { name: 'Alice Smith' } } as never)).toBe('Alice Smith')
  })

  it('revokes a token', async () => {
    const transport = new MockTransport({
      [`POST ${auth}/oauth/revoke`]: { status: 200, body: '' },
    })
    await expect(new Client(config, transport).revoke('rt-1')).resolves.toBeUndefined()
  })

  it('verifies a token end to end (discovery + JWKS + Ed25519)', async () => {
    const keys = await makeKeys()
    const transport = new MockTransport({
      [`GET ${auth}/.well-known/identity-node.json`]: {
        status: 200,
        body: JSON.stringify({ node_id: 'idm:s1.corp', display_name: 'S1', keys: [], endpoints: {} }),
      },
      [`GET ${auth}/oauth/jwks.json`]: { status: 200, body: JSON.stringify(keys.jwks) },
    })
    const token = await signToken(
      keys.privateKey,
      'k1',
      '{"iss":"idm:s1.corp","aud":"shop","sub":"alice@s1.corp","exp":2000}',
    )
    const claims = await new Client(config, transport).verifyToken(token, {
      audience: 'shop',
      now: 1500,
    })
    expect(claims.sub).toBe('alice@s1.corp')
    expect(claims.iss).toBe('idm:s1.corp')
  })
})

describe('encodeQuery', () => {
  it('sorts keys and percent-encodes values', () => {
    expect(encodeQuery({ b: '2', a: 'x y' })).toBe('a=x%20y&b=2')
  })
})
