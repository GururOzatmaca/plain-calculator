import type { Action } from './reducer'

export function keyToAction(key: string): Action | null {
  if (/^[0-9]$/.test(key)) {
    return { type: 'digit', digit: key }
  }
  switch (key) {
    case '.':
    case ',':
      return { type: 'decimal' }
    case '+':
      return { type: 'operator', operation: 'add' }
    case '-':
      return { type: 'operator', operation: 'subtract' }
    case '*':
    case 'x':
      return { type: 'operator', operation: 'multiply' }
    case '/':
      return { type: 'operator', operation: 'divide' }
    case '^':
      return { type: 'operator', operation: 'power' }
    case '%':
      return { type: 'unary', operation: 'percent' }
    case 'r':
      return { type: 'unary', operation: 'sqrt' }
    case 'Enter':
    case '=':
      return { type: 'equals' }
    case 'Backspace':
      return { type: 'backspace' }
    case 'Escape':
    case 'c':
    case 'C':
      return { type: 'clear' }
    default:
      return null
  }
}
