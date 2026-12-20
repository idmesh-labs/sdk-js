/** Error returned for non-2xx answers of an authority. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly description: string

  constructor(status: number, code: string, description: string) {
    super(description ? `idmesh: ${code}: ${description}` : `idmesh: ${code || `HTTP ${status}`}`)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.description = description
  }
}
