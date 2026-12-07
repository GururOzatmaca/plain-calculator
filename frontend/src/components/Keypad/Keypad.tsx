import type { ReactNode } from 'react'
import type { Action } from '../../calculator/reducer'
import styles from './Keypad.module.css'

type KeyVariant = 'digit' | 'fn' | 'op' | 'clear' | 'equals'

type KeyDefinition = {
  label: ReactNode
  name: string
  action: Action
  variant: KeyVariant
}

const BackspaceIcon = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z" />
    <path d="M17 9.5l-5 5M12 9.5l5 5" />
  </svg>
)

function digit(value: string): KeyDefinition {
  return { label: value, name: value, action: { type: 'digit', digit: value }, variant: 'digit' }
}

const KEYS: KeyDefinition[] = [
  { label: 'C', name: 'Clear', action: { type: 'clear' }, variant: 'clear' },
  { label: BackspaceIcon, name: 'Backspace', action: { type: 'backspace' }, variant: 'fn' },
  { label: '%', name: 'Percent', action: { type: 'unary', operation: 'percent' }, variant: 'fn' },
  { label: '÷', name: 'Divide', action: { type: 'operator', operation: 'divide' }, variant: 'op' },
  digit('7'),
  digit('8'),
  digit('9'),
  { label: '×', name: 'Multiply', action: { type: 'operator', operation: 'multiply' }, variant: 'op' },
  digit('4'),
  digit('5'),
  digit('6'),
  { label: '−', name: 'Subtract', action: { type: 'operator', operation: 'subtract' }, variant: 'op' },
  digit('1'),
  digit('2'),
  digit('3'),
  { label: '+', name: 'Add', action: { type: 'operator', operation: 'add' }, variant: 'op' },
  { label: '√x', name: 'Square root', action: { type: 'unary', operation: 'sqrt' }, variant: 'fn' },
  digit('0'),
  { label: '.', name: 'Decimal point', action: { type: 'decimal' }, variant: 'digit' },
  {
    label: (
      <span>
        x<sup>y</sup>
      </span>
    ),
    name: 'Power',
    action: { type: 'operator', operation: 'power' },
    variant: 'op',
  },
  { label: '=', name: 'Equals', action: { type: 'equals' }, variant: 'equals' },
]

const VARIANT_CLASSES: Record<KeyVariant, string> = {
  digit: styles.key,
  fn: `${styles.key} ${styles.fn}`,
  op: `${styles.key} ${styles.op}`,
  clear: `${styles.key} ${styles.fn} ${styles.clear}`,
  equals: `${styles.key} ${styles.equals}`,
}

type KeypadProps = {
  onAction: (action: Action) => void
}

export function Keypad({ onAction }: KeypadProps) {
  return (
    <div className={styles.keypad}>
      {KEYS.map((key) => (
        <button
          key={key.name}
          type="button"
          className={VARIANT_CLASSES[key.variant]}
          aria-label={key.name}
          onClick={() => onAction(key.action)}
        >
          {key.label}
        </button>
      ))}
    </div>
  )
}
