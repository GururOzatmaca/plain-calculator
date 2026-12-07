import { describe, expect, it } from 'vitest'
import { describePending, describeUnary, formatNumber } from './format'

describe('formatNumber', () => {
  it.each([
    [5, '5'],
    [2.5, '2.5'],
    [0.1 + 0.2, '0.3'],
    [1.1 * 3, '3.3'],
    [2 / 3, '0.666666666666667'],
    [-30, '−30'],
    [-0, '0'],
    [123456.789, '123456.789'],
    [123456789012345, '123456789012345'],
    [1e15, '1e+15'],
    [1.5e21, '1.5e+21'],
    [1e-7, '1e-7'],
  ])('formats %s as %s', (value, expected) => {
    expect(formatNumber(value)).toBe(expected)
  })
})

describe('describePending', () => {
  it('shows the left operand and operator symbol', () => {
    expect(describePending(-5, 'multiply')).toBe('−5 ×')
    expect(describePending(10, 'divide')).toBe('10 ÷')
  })
})

describe('describeUnary', () => {
  it('shows square root and percent notation', () => {
    expect(describeUnary('sqrt', 9)).toBe('√(9)')
    expect(describeUnary('percent', 28)).toBe('28%')
  })
})
