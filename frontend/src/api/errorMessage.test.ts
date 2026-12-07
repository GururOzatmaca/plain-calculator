import { describe, expect, it } from 'vitest'
import { ApiError } from './calculate'
import { errorMessage } from './errorMessage'

describe('errorMessage', () => {
  it.each([
    ['DIVISION_BY_ZERO', 'Cannot divide by zero'],
    ['NEGATIVE_SQRT', 'Cannot take the square root of a negative number'],
    ['RESULT_NOT_FINITE', 'Result is too large or undefined'],
    ['NETWORK_ERROR', 'Cannot reach the server. Check your connection and try again.'],
  ])('maps %s to a friendly message', (code, expected) => {
    expect(errorMessage(new ApiError(code, 'raw backend text', 422))).toBe(expected)
  })

  it('falls back to a generic message for codes the user cannot act on', () => {
    expect(errorMessage(new ApiError('INVALID_JSON', 'invalid JSON', 400))).toBe(
      'Something went wrong. Please try again.',
    )
  })

  it('falls back to a generic message for non-API errors', () => {
    expect(errorMessage(new Error('boom'))).toBe('Something went wrong. Please try again.')
  })

  it('does not treat inherited object keys as known codes', () => {
    expect(errorMessage(new ApiError('toString', 'x', 400))).toBe('Something went wrong. Please try again.')
  })
})
