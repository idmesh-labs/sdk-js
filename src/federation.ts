import { Jwk } from './jwks'
import { checkResponse, encodeQuery, FetchTransport, HttpTransport } from './transport'

/** Authenticates a host system against a peer authority. */
export interface FederationConfig {
  authorityUrl: string
  nodeId: string
  peerToken: string
  timeoutMs?: number
}

/** One signed entry of an authority's hash-chained log. */
export interface FederationEvent {
  seq: number
  prev: string
  type: string
  issuer: string
  iat: string
  payload: unknown
  sig: string
}

/** One page of pulled events. */
export interface EventPage {
  events: FederationEvent[]
  next: number
  has_more: boolean
}

/** A mutually signed account association. */
export interface Link {
  a: string
  b: string
  iat: string
  sig_a: string
  sig_b?: string
  status?: string
}

/** Key set published by a peer. */
export interface NodeKeys {
  node_id: string
  signing: Jwk[]
  encryption: Jwk[]
}

/** Talks to peer authorities with a peer token. */
export class FederationClient {
  private readonly baseUrl: string
  private readonly headers: Record<string, string>
  private readonly transport: HttpTransport

  constructor(config: FederationConfig, transport?: HttpTransport) {
    this.baseUrl = config.authorityUrl.replace(/\/+$/, '')
    this.headers = {
      Authorization: `Bearer ${config.peerToken}`,
      Accept: 'application/json',
      'X-IdMesh-Node': config.nodeId,
    }
    this.transport = transport ?? new FetchTransport(config.timeoutMs ?? 15_000)
  }

  private endpoint(path: string): string {
    return `${this.baseUrl}${path}`
  }

  /** Fetches one page of the peer's event log. */
  async pullEvents(since = 0, limit = 100): Promise<EventPage> {
    const query = encodeQuery({ since: String(since), limit: String(limit) })
    const response = await this.transport.get(
      `${this.endpoint('/federation/v1/events')}?${query}`,
      this.headers,
    )
    return JSON.parse(await checkResponse(response)) as EventPage
  }

  /** Fetches the signed revocation bundle (raw JSON, verified by the authority). */
  async pullRevocations(): Promise<string> {
    const response = await this.transport.get(this.endpoint('/federation/v1/revocations'), this.headers)
    return checkResponse(response)
  }

  /** Fetches the peer's current signing and encryption keys. */
  async fetchKeys(): Promise<NodeKeys> {
    const response = await this.transport.get(this.endpoint('/federation/v1/keys'), this.headers)
    return JSON.parse(await checkResponse(response)) as NodeKeys
  }

  /** Lists the account links involving an FQID. */
  async listLinks(fqid: string): Promise<Link[]> {
    const query = encodeQuery({ fqid })
    const response = await this.transport.get(
      `${this.endpoint('/federation/v1/links')}?${query}`,
      this.headers,
    )
    return JSON.parse(await checkResponse(response)) as Link[]
  }
}
