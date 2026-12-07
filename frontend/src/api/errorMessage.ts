import { ApiError } from './calculate'

const GENERIC_MESSAGE = 'Something went wrong. Please try again.'

const MESSAGES: Record<string, string> = {
  DIVISION_BY_ZERO: 'Cannot divide by zero',
  NEGATIVE_SQRT: 'Cannot take the square root of a negative number',
  RESULT_NOT_FINITE: 'Result is too large or undefined',
  NETWORK_ERROR: 'Cannot reach the server. Check your connection and try again.',
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError && Object.hasOwn(MESSAGES, error.code)) {
    return MESSAGES[error.code]
  }
  return GENERIC_MESSAGE
}
