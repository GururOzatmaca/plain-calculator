import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, calculate } from './calculate'

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockFetch(implementation: () => Promise<Response>) {
  const fetchMock = vi.fn(implementation)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('calculate', () => {
  it('posts the operation as JSON and returns the result', async () => {
    const fetchMock = mockFetch(async () => jsonResponse(200, { result: 2.5 }))

    await expect(calculate({ operation: 'divide', operands: [10, 4] })).resolves.toBe(2.5)

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ operation: 'divide', operands: [10, 4] }),
      signal: undefined,
    })
  })

  it('throws the backend error code and message on 422', async () => {
    mockFetch(async () =>
      jsonResponse(422, { error: { code: 'DIVISION_BY_ZERO', message: 'division by zero' } }),
    )

    const promise = calculate({ operation: 'divide', operands: [1, 0] })

    await expect(promise).rejects.toBeInstanceOf(ApiError)
    await expect(promise).rejects.toMatchObject({
      code: 'DIVISION_BY_ZERO',
      message: 'division by zero',
      status: 422,
    })
  })

  it('throws the backend error on 400', async () => {
    mockFetch(async () =>
      jsonResponse(400, { error: { code: 'UNKNOWN_OPERATION', message: 'unknown operation' } }),
    )

    await expect(calculate({ operation: 'sqrt', operands: [4] })).rejects.toMatchObject({
      code: 'UNKNOWN_OPERATION',
      status: 400,
    })
  })

  it('throws NETWORK_ERROR when the request cannot be sent', async () => {
    mockFetch(async () => {
      throw new TypeError('Failed to fetch')
    })

    await expect(calculate({ operation: 'add', operands: [1, 2] })).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      status: null,
    })
  })

  it('rethrows the abort error unchanged when the request is aborted', async () => {
    const abortError = new DOMException('aborted', 'AbortError')
    mockFetch(async () => {
      throw abortError
    })
    const controller = new AbortController()
    controller.abort()

    await expect(calculate({ operation: 'add', operands: [1, 2] }, controller.signal)).rejects.toBe(abortError)
  })

  it('throws INVALID_RESPONSE when a success body has the wrong shape', async () => {
    mockFetch(async () => jsonResponse(200, { result: '5' }))

    await expect(calculate({ operation: 'add', operands: [2, 3] })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
      status: 200,
    })
  })

  it('throws INVALID_RESPONSE when an error body is not JSON', async () => {
    mockFetch(async () => new Response('Bad Gateway', { status: 502 }))

    await expect(calculate({ operation: 'add', operands: [2, 3] })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
      message: 'Calculator service error (status 502).',
      status: 502,
    })
  })
})
