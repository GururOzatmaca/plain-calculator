import type { BinaryOperation, UnaryOperation } from '../api/types'

export const SIGNIFICANT_DIGITS = 15
const EXPONENT_THRESHOLD = 1e15

export const OPERATOR_SYMBOLS: Record<BinaryOperation, string> = {
  add: '+',
  subtract: '−',
  multiply: '×',
  divide: '÷',
  power: '^',
}

export function withMinusSign(text: string): string {
  return text.startsWith('-') ? `−${text.slice(1)}` : text
}

export function formatNumber(value: number): string {
  const rounded = Number(value.toPrecision(SIGNIFICANT_DIGITS))
  if (rounded === 0) {
    return '0'
  }
  const text = Math.abs(rounded) >= EXPONENT_THRESHOLD ? rounded.toExponential() : String(rounded)
  return withMinusSign(text)
}

export function describePending(left: number, operation: BinaryOperation): string {
  return `${formatNumber(left)} ${OPERATOR_SYMBOLS[operation]}`
}

export function describeUnary(operation: UnaryOperation, value: number): string {
  return operation === 'sqrt' ? `√(${formatNumber(value)})` : `${formatNumber(value)}%`
}
