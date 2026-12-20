/**
 * idmesh SDK for JavaScript and TypeScript systems.
 *
 * Phase 1 skeleton: configuration and URL helpers only. Token verification,
 * middleware and federation helpers arrive in later phases.
 */

export const VERSION = '0.1.0'

export interface Config {
  authorityUrl: string
  clientId: string
  clientSecret?: string
  redirectUri: string
  scopes?: string[]
  timeoutMs?: number
}

export class Client {
  readonly config: Config & { scopes: string[]; timeoutMs: number }

  constructor(config: Config) {
    this.config = {
      scopes: ['openid', 'profile'],
      timeoutMs: 15_000,
      ...config,
    }
  }

  /** Node metadata endpoint of the authority. */
  discoveryUrl(): string {
    return `${trimSlash(this.config.authorityUrl)}/.well-known/identity-node.json`
  }

  /** Browser login URL. PKCE is added when the authorization flow lands. */
  authorizeUrl(state: string): string {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      state,
      scope: this.config.scopes.join(' '),
    })
    return `${trimSlash(this.config.authorityUrl)}/oauth/authorize?${params.toString()}`
  }
}

function trimSlash(url: string): string {
  return url.replace(/\/+$/, '')
}
