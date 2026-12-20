import type { HttpTransport, HttpResponse } from '../transport'

/**
 * Serves canned HTTP responses for SDK tests, keyed by "METHOD url".
 *
 * ```ts
 * const transport = new MockTransport({
 *   'GET http://auth.local/oauth/jwks.json': { status: 200, body: '{"keys":[]}' },
 * })
 * ```
 */
export class MockTransport implements HttpTransport {
  constructor(private readonly responses: Record<string, HttpResponse> = {}) {}

  async get(url: string): Promise<HttpResponse> {
    return this.lookup('GET', url)
  }

  async post(url: string): Promise<HttpResponse> {
    return this.lookup('POST', url)
  }

  private lookup(method: string, url: string): HttpResponse {
    const response = this.responses[`${method} ${url}`]
    if (!response) {
      throw new Error(`mock: no response for ${method} ${url}`)
    }
    return response
  }
}
