import { describe, expect, it } from 'vitest'
import { encodeQuery, FederationClient, type FederationConfig } from '../src/index'
import { MockTransport } from '../src/testing/mock'

const peer = 'http://peer.local'
const config: FederationConfig = {
  authorityUrl: peer,
  nodeId: 'idm:s2.corp',
  peerToken: 'peer-token',
}

describe('FederationClient', () => {
  it('pulls events and keeps the type field', async () => {
    const query = encodeQuery({ since: '0', limit: '2' })
    const transport = new MockTransport({
      [`GET ${peer}/federation/v1/events?${query}`]: {
        status: 200,
        body: JSON.stringify({
          events: [
            {
              seq: 1,
              prev: '',
              type: 'account.link',
              issuer: 'idm:s1.corp',
              iat: '2026-01-01T00:00:00Z',
              payload: { a: 'alice@s1.corp' },
              sig: 'sig-1',
            },
          ],
          next: 2,
          has_more: false,
        }),
      },
    })
    const page = await new FederationClient(config, transport).pullEvents(0, 2)
    expect(page.events).toHaveLength(1)
    expect(page.events[0]?.type).toBe('account.link')
    expect(page.events[0]?.seq).toBe(1)
    expect(page.next).toBe(2)
    expect(page.has_more).toBe(false)
  })

  it('surfaces peer errors', async () => {
    const query = encodeQuery({ since: '0', limit: '10' })
    const transport = new MockTransport({
      [`GET ${peer}/federation/v1/events?${query}`]: {
        status: 401,
        body: JSON.stringify({ error: 'unauthorized' }),
      },
    })
    await expect(new FederationClient(config, transport).pullEvents(0, 10)).rejects.toThrow(
      'unauthorized',
    )
  })

  it('lists account links', async () => {
    const query = encodeQuery({ fqid: 'alice@s1.corp' })
    const transport = new MockTransport({
      [`GET ${peer}/federation/v1/links?${query}`]: {
        status: 200,
        body: JSON.stringify([
          { a: 'alice@s1.corp', b: 'alice@s2.corp', iat: 'x', sig_a: 's1', sig_b: 's2', status: 'active' },
        ]),
      },
    })
    const links = await new FederationClient(config, transport).listLinks('alice@s1.corp')
    expect(links).toHaveLength(1)
    expect(links[0]?.b).toBe('alice@s2.corp')
    expect(links[0]?.status).toBe('active')
  })

  it('fetches node keys', async () => {
    const transport = new MockTransport({
      [`GET ${peer}/federation/v1/keys`]: {
        status: 200,
        body: JSON.stringify({
          node_id: 'idm:s1.corp',
          signing: [{ kty: 'OKP', crv: 'Ed25519', kid: 'k1', x: 'AAAA' }],
          encryption: [],
        }),
      },
    })
    const keys = await new FederationClient(config, transport).fetchKeys()
    expect(keys.node_id).toBe('idm:s1.corp')
    expect(keys.signing[0]?.kid).toBe('k1')
    expect(keys.encryption).toHaveLength(0)
  })

  it('returns the raw revocation bundle', async () => {
    const transport = new MockTransport({
      [`GET ${peer}/federation/v1/revocations`]: {
        status: 200,
        body: JSON.stringify({ issued_at: '2026-01-01T00:00:00Z', entries: [], sig: 'x' }),
      },
    })
    const bundle = await new FederationClient(config, transport).pullRevocations()
    expect(bundle).toContain('issued_at')
  })
})
