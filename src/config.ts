/** Settings a host system needs to talk to its authority. */
export interface Config {
  authorityUrl: string
  clientId: string
  clientSecret?: string
  redirectUri: string
  scopes?: string[]
  timeoutMs?: number
  clockSkewSeconds?: number
}

/** Config with all defaults applied and the URL normalized. */
export interface ResolvedConfig {
  authorityUrl: string
  clientId: string
  clientSecret: string
  redirectUri: string
  scopes: string[]
  timeoutMs: number
  clockSkewSeconds: number
}

export function resolveConfig(config: Config): ResolvedConfig {
  return {
    authorityUrl: config.authorityUrl.replace(/\/+$/, ''),
    clientId: config.clientId,
    clientSecret: config.clientSecret ?? '',
    redirectUri: config.redirectUri,
    scopes: config.scopes ?? ['openid', 'profile'],
    timeoutMs: config.timeoutMs ?? 15_000,
    clockSkewSeconds: config.clockSkewSeconds ?? 300,
  }
}

export function validateConfig(config: ResolvedConfig): void {
  if (!config.authorityUrl) {
    throw new Error('idmesh: authorityUrl is required')
  }
  if (!/^https?:\/\//.test(config.authorityUrl)) {
    throw new Error('idmesh: authorityUrl must start with http:// or https://')
  }
  if (!config.clientId) {
    throw new Error('idmesh: clientId is required')
  }
  if (!config.redirectUri) {
    throw new Error('idmesh: redirectUri is required')
  }
  if (config.timeoutMs <= 0) {
    throw new Error('idmesh: timeoutMs must be positive')
  }
  if (config.clockSkewSeconds < 0) {
    throw new Error('idmesh: clockSkewSeconds cannot be negative')
  }
}
