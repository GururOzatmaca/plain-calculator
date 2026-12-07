import type { CalculateRequest } from './types'

const ENDPOINT = '/api/v1/calculate'

export class ApiError extends Error {
  readonly code: string
  readonly status: number | null

  constructor(code: string, message: string, status: number | null = null) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

export async function calculate(request: CalculateRequest, signal?: AbortSignal): Promise<number> {
  let response: Response
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    })
  } catch (error) {
    if (signal?.aborted) {
      throw error
    }
    throw new ApiError('NETWORK_ERROR', 'Could not reach the calculator service.')
  }

  const body: unknown = await response.json().catch(() => null)

  if (response.ok) {
    if (isResultBody(body)) {
      return body.result
    }
    throw new ApiError('INVALID_RESPONSE', 'Unexpected response from the calculator service.', response.status)
  }

  if (isErrorBody(body)) {
    throw new ApiError(body.error.code, body.error.message, response.status)
  }
  throw new ApiError('INVALID_RESPONSE', `Calculator service error (status ${response.status}).`, response.status)
}

function isResultBody(body: unknown): body is { result: number } {
  return typeof body === 'object' && body !== null && 'result' in body && typeof body.result === 'number'
}

function isErrorBody(body: unknown): body is { error: { code: string; message: string } } {
  if (typeof body !== 'object' || body === null || !('error' in body)) {
    return false
  }
  const { error } = body
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string' &&
    'message' in error &&
    typeof error.message === 'string'
  )
}
