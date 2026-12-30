import { base64urlEncode } from './base64url'
import { Config, resolveConfig, ResolvedConfig, validateConfig } from './config'
import { Jwk, Jwks, parseJwks } from './jwks'
import { TokenClaims, verifyJwt, VerifyOptions } from './jwt'
import { newPkce, randomBytes } from './pkce'
import { checkResponse, encodeQuery, FetchTransport, HttpTransport } from './transport'

/** Discovery document of an authority. */
export interface NodeMetadata {
  node_id: string
  display_name: string
  keys: Jwk[]
  endpoints: Record<string, string>
  max_staleness_seconds?: number
}

/** OAuth token response. */
export interface TokenSet {
  access_token: string
  token_type: string
  expires_in: number
  refresh_token?: string
  id_token?: string
  scope?: string
}

/** User-defined attributes stored on the authority with predefined name and avatar keys. */
export type AdditionalUserData = Record<string, unknown>

/** Standard subset of /userinfo claims. */
export interface UserInfo {
  sub: string
  name?: string
  email?: string
  email_verified?: boolean
  preferred_username?: string
  avatar?: string
  additional?: AdditionalUserData
}

/** Returns the display name from additional, falling back to the flat name claim. */
export function userInfoName(info: UserInfo): string {
  const name = info.additional?.name
  return typeof name === 'string' && name !== '' ? name : (info.name ?? '')
}

/** Returns the avatar URL from additional, falling back to the flat avatar claim. */
export function userInfoAvatar(info: UserInfo): string {
  const avatar = info.additional?.avatar
  return typeof avatar === 'string' && avatar !== '' ? avatar : (info.avatar ?? '')
}

/**
 * Everything a caller must keep between redirect and callback:
 * the URL to redirect to, plus the PKCE verifier and state.
 */
export interface LoginRequest {
  url: string
  state: string
  verifier: string
  challenge: string
}

/** Talks to an idmesh authority on behalf of one relying system. */
export class Client {
  readonly config: ResolvedConfig
  private readonly transport: HttpTransport

  constructor(config: Config, transport?: HttpTransport) {
    this.config = resolveConfig(config)
    validateConfig(this.config)
    this.transport = transport ?? new FetchTransport(this.config.timeoutMs)
  }

  /** Joins the authority base URL with an absolute path. */
  endpoint(path: string): string {
    return `${this.config.authorityUrl}${path}`
  }

  /** Node metadata endpoint. */
  discoveryUrl(): string {
    return this.endpoint('/.well-known/identity-node.json')
  }

  async discovery(): Promise<NodeMetadata> {
    const response = await this.transport.get(this.discoveryUrl(), { Accept: 'application/json' })
    return JSON.parse(await checkResponse(response)) as NodeMetadata
  }

  /**
   * Starts an authorization code flow with PKCE.
   * Keep `verifier` and `state` in the user session, then redirect to `url`.
   */
  async beginLogin(): Promise<LoginRequest> {
    const pkce = await newPkce()
    const state = base64urlEncode(randomBytes(16))
    const url = `${this.endpoint('/oauth/authorize')}?${encodeQuery({
      response_type: 'code',
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      state,
      scope: this.config.scopes.join(' '),
      code_challenge: pkce.challenge,
      code_challenge_method: 'S256',
    })}`
    return { url, state, verifier: pkce.verifier, challenge: pkce.challenge }
  }

  /** Redeems an authorization code together with its PKCE verifier. */
  async exchangeCode(code: string, verifier: string): Promise<TokenSet> {
    return this.tokenRequest({
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.config.redirectUri,
      client_id: this.config.clientId,
      code_verifier: verifier,
    })
  }

  /** Exchanges a refresh token for a new token set. */
  async refresh(refreshToken: string): Promise<TokenSet> {
    return this.tokenRequest({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: this.config.clientId,
    })
  }

  private async tokenRequest(form: Record<string, string>): Promise<TokenSet> {
    const data: Record<string, string> = { ...form }
    if (this.config.clientSecret) {
      data.client_secret = this.config.clientSecret
    }
    const response = await this.transport.post(
      this.endpoint('/oauth/token'),
      { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      new URLSearchParams(data).toString(),
    )
    return JSON.parse(await checkResponse(response)) as TokenSet
  }

  /** Revokes an access or refresh token (RFC 7009). */
  async revoke(token: string): Promise<void> {
    const form: Record<string, string> = { token, client_id: this.config.clientId }
    if (this.config.clientSecret) {
      form.client_secret = this.config.clientSecret
    }
    const response = await this.transport.post(
      this.endpoint('/oauth/revoke'),
      { 'Content-Type': 'application/x-www-form-urlencoded' },
      new URLSearchParams(form).toString(),
    )
    await checkResponse(response)
  }

  /** Claims for an access token. */
  async userinfo(accessToken: string): Promise<UserInfo> {
    const response = await this.transport.get(this.endpoint('/userinfo'), {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    })
    const info = JSON.parse(await checkResponse(response)) as UserInfo
    if (!info.name) info.name = userInfoName(info)
    if (!info.avatar) info.avatar = userInfoAvatar(info)
    return info
  }

  /** Downloads the authority public keys. */
  async fetchJwks(): Promise<Jwks> {
    const response = await this.transport.get(this.endpoint('/oauth/jwks.json'), {
      Accept: 'application/json',
    })
    return parseJwks(await checkResponse(response))
  }

  /**
   * Verifies a token against the authority JWKS and validates its claims.
   * When opts.issuer is empty, the node id from discovery is used.
   */
  async verifyToken(token: string, opts: VerifyOptions = {}): Promise<TokenClaims> {
    const issuer = opts.issuer || (await this.discovery()).node_id
    const jwks = await this.fetchJwks()
    return verifyJwt(token, jwks, { ...opts, issuer })
  }
}
