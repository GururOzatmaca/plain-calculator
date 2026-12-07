import { describe, expect, it } from 'vitest'
import { keyToAction } from './keys'

describe('keyToAction', () => {
  it.each([
    ['7', { type: 'digit', digit: '7' }],
    ['.', { type: 'decimal' }],
    ['-', { type: 'operator', operation: 'subtract' }],
    ['*', { type: 'operator', operation: 'multiply' }],
    ['^', { type: 'operator', operation: 'power' }],
    ['%', { type: 'unary', operation: 'percent' }],
    ['r', { type: 'unary', operation: 'sqrt' }],
    ['Enter', { type: 'equals' }],
    ['Backspace', { type: 'backspace' }],
    ['Escape', { type: 'clear' }],
  ])('maps %s', (key, expected) => {
    expect(keyToAction(key)).toEqual(expected)
  })

  it('ignores unrelated keys', () => {
    expect(keyToAction('a')).toBeNull()
    expect(keyToAction('Shift')).toBeNull()
  })
})
