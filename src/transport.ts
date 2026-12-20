import { ApiError } from './errors'

/** Transport-neutral HTTP response. */
export interface HttpResponse {
  status: number
  body: string
}

/** Builds a URL query in sorted key order (deterministic for signatures/tests). */
export function encodeQuery(params: Record<string, string>): string {
  return Object.keys(params)
    .sort()
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(params[key] ?? '')}`)
    .join('&')
}

/** Returns a 2xx body, or throws an ApiError carrying the OAuth error details. */
export async function checkResponse(response: HttpResponse): Promise<string> {
  if (response.status >= 200 && response.status < 300) {
    return response.body
  }
  let code = ''
  let description = ''
  try {
    const payload = JSON.parse(response.body) as { error?: string; error_description?: string }
    code = payload.error ?? ''
    description = payload.error_description ?? ''
  } catch {
    description = response.body
  }
  throw new ApiError(response.status, code, description)
}

/** The HTTP seam. The default implementation uses fetch; tests inject a mock. */
export interface HttpTransport {
  get(url: string, headers: Record<string, string>): Promise<HttpResponse>
  post(url: string, headers: Record<string, string>, body: string): Promise<HttpResponse>
}

/** fetch-based transport with an abort timeout. Works in Node 18+ and browsers. */
export class FetchTransport implements HttpTransport {
  constructor(private readonly timeoutMs = 15_000) {}

  async get(url: string, headers: Record<string, string>): Promise<HttpResponse> {
    return this.request(url, { method: 'GET', headers })
  }

  async post(url: string, headers: Record<string, string>, body: string): Promise<HttpResponse> {
    return this.request(url, { method: 'POST', headers, body })
  }

  private async request(url: string, init: RequestInit): Promise<HttpResponse> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.timeoutMs)
    try {
      const response = await fetch(url, { ...init, signal: controller.signal })
      return { status: response.status, body: await response.text() }
    } finally {
      clearTimeout(timer)
    }
  }
}
