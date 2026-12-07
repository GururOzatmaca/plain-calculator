import { describe, expect, it } from 'vitest'
import { displayValue, initialState, isLoading, reducer, type Action, type State } from './reducer'
import { keyToAction } from './keys'

function press(keys: string, state: State = initialState): State {
  return keys.split(' ').reduce((current, key) => {
    const action = keyToAction(key)
    if (!action) {
      throw new Error(`unmapped key ${key}`)
    }
    return reducer(current, action)
  }, state)
}

function dispatch(state: State, ...actions: Action[]): State {
  return actions.reduce(reducer, state)
}

describe('number entry', () => {
  it('builds the number from digits and replaces a leading zero', () => {
    expect(displayValue(press('0 7 2'))).toBe('72')
  })

  it('allows only one decimal point and prefixes a leading zero', () => {
    expect(displayValue(press('. 5 . 2'))).toBe('0.52')
  })

  it('limits input to 15 digits', () => {
    expect(displayValue(press('1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6'))).toBe('123456789012345')
  })

  it('removes the last digit on backspace', () => {
    expect(displayValue(press('1 2 3 Backspace'))).toBe('12')
  })

  it('shows 0 initially', () => {
    expect(displayValue(initialState)).toBe('0')
  })
})

describe('binary operations', () => {
  it('sends the pending calculation on equals', () => {
    const state = press('2 + 3 Enter')

    expect(state.request).toEqual({ operation: 'add', operands: [2, 3] })
    expect(state.expression).toBe('2 + 3 =')
    expect(isLoading(state)).toBe(true)
  })

  it('keeps showing the second number while waiting for the backend', () => {
    expect(displayValue(press('2 + 3 Enter'))).toBe('3')
  })

  it('shows every typed digit exactly as it will be sent', () => {
    const state = press('1 2 3 4 5 6 7 8 9 0 1 2 3 +')

    expect(state.expression).toBe('1234567890123 +')
    expect(state.pending).toEqual({ left: 1234567890123, operation: 'add' })
  })

  it('shows the result when the backend responds', () => {
    const state = dispatch(press('2 + 3 Enter'), { type: 'resolved', value: 5 })

    expect(displayValue(state)).toBe('5')
    expect(state.expression).toBe('2 + 3 =')
    expect(isLoading(state)).toBe(false)
  })

  it('starts a negative number when minus is pressed first', () => {
    const state = press('- 5 * 6 Enter')

    expect(state.request).toEqual({ operation: 'multiply', operands: [-5, 6] })
    expect(state.expression).toBe('−5 × 6 =')
    expect(displayValue(dispatch(state, { type: 'resolved', value: -30 }))).toBe('−30')
  })

  it('starts a negative number when minus follows another operator', () => {
    expect(press('5 * - 3 Enter').request).toEqual({ operation: 'multiply', operands: [5, -3] })
  })

  it('drops a lone leading minus when another operator follows', () => {
    const state = press('- +')

    expect(displayValue(state)).toBe('0')
    expect(state.pending).toBeNull()
  })

  it('replaces the operator when two are pressed in a row', () => {
    const state = press('2 + *')

    expect(state.pending).toEqual({ left: 2, operation: 'multiply' })
    expect(state.expression).toBe('2 ×')
  })

  it('calculates the pending operation before chaining the next one', () => {
    const chained = press('2 + 3 *')
    expect(chained.request).toEqual({ operation: 'add', operands: [2, 3] })

    const state = dispatch(chained, { type: 'resolved', value: 5 })
    expect(state.pending).toEqual({ left: 5, operation: 'multiply' })
    expect(state.expression).toBe('5 ×')
    expect(displayValue(state)).toBe('5')
  })

  it('ignores equals when no second number was entered', () => {
    const state = press('2 +')
    expect(press('Enter', state)).toBe(state)
  })

  it('ignores equals when nothing is pending', () => {
    const state = press('7')
    expect(press('Enter', state)).toBe(state)
  })
})

describe('unary operations', () => {
  it('applies square root immediately', () => {
    const state = press('9 r')

    expect(state.request).toEqual({ operation: 'sqrt', operands: [9] })
    expect(state.expression).toBe('√(9) =')
    expect(displayValue(dispatch(state, { type: 'resolved', value: 3 }))).toBe('3')
  })

  it('uses a percent result as the second operand', () => {
    const percent = press('7 8 * 2 8 %')
    expect(percent.request).toEqual({ operation: 'percent', operands: [28] })
    expect(percent.expression).toBe('78 ×')

    const resolved = dispatch(percent, { type: 'resolved', value: 0.28 })
    expect(displayValue(resolved)).toBe('0.28')
    expect(press('Enter', resolved).request).toEqual({ operation: 'multiply', operands: [78, 0.28] })
  })

  it('applies a unary key to the displayed number right after an operator', () => {
    const state = press('5 * r')

    expect(state.request).toEqual({ operation: 'sqrt', operands: [5] })
    expect(state.expression).toBe('5 ×')
  })

  it('applies a unary key to a chained result', () => {
    const chained = dispatch(press('2 + 3 *'), { type: 'resolved', value: 5 })

    expect(press('%', chained).request).toEqual({ operation: 'percent', operands: [5] })
  })
})

describe('after a result', () => {
  const result = dispatch(press('2 + 3 Enter'), { type: 'resolved', value: 5 })

  it('starts a fresh calculation when a digit is typed', () => {
    const state = press('7', result)

    expect(displayValue(state)).toBe('7')
    expect(state.expression).toBe('')
  })

  it('continues from the result when an operator is pressed', () => {
    expect(press('-', result).pending).toEqual({ left: 5, operation: 'subtract' })
  })

  it('does nothing on backspace', () => {
    expect(press('Backspace', result)).toBe(result)
  })
})

describe('errors and loading', () => {
  const failed = dispatch(press('1 / 0 Enter'), { type: 'rejected', message: 'division by zero' })

  it('shows the error message and keeps the expression', () => {
    expect(displayValue(failed)).toBe('division by zero')
    expect(failed.expression).toBe('1 ÷ 0 =')
  })

  it('clears the error on the next key and applies that key', () => {
    const state = press('4', failed)

    expect(state.error).toBeNull()
    expect(displayValue(state)).toBe('4')
  })

  it('ignores keys while a request is in flight', () => {
    const loading = press('2 + 3 Enter')
    expect(press('7', loading)).toBe(loading)
  })

  it('cancels the request on clear and ignores the late response', () => {
    const cleared = press('Escape', press('2 + 3 Enter'))

    expect(cleared).toEqual(initialState)
    expect(dispatch(cleared, { type: 'resolved', value: 5 })).toBe(cleared)
  })
})
