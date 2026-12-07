import type { BinaryOperation, CalculateRequest, UnaryOperation } from '../api/types'
import { describePending, describeUnary, formatNumber, SIGNIFICANT_DIGITS, withMinusSign } from './format'

const MAX_DIGITS = SIGNIFICANT_DIGITS

type Pending = { left: number; operation: BinaryOperation }

export type State = {
  entry: string
  operand: number | null
  pending: Pending | null
  request: CalculateRequest | null
  chainOperation: BinaryOperation | null
  expression: string
  error: string | null
}

export type Action =
  | { type: 'digit'; digit: string }
  | { type: 'decimal' }
  | { type: 'operator'; operation: BinaryOperation }
  | { type: 'unary'; operation: UnaryOperation }
  | { type: 'equals' }
  | { type: 'backspace' }
  | { type: 'clear' }
  | { type: 'resolved'; value: number }
  | { type: 'rejected'; message: string }

export const initialState: State = {
  entry: '',
  operand: null,
  pending: null,
  request: null,
  chainOperation: null,
  expression: '',
  error: null,
}

export function reducer(state: State, action: Action): State {
  if (action.type === 'clear') {
    return initialState
  }
  if (action.type === 'resolved') {
    return state.request ? resolve(state, state.request, action.value) : state
  }
  if (action.type === 'rejected') {
    return state.request ? { ...initialState, expression: state.expression, error: action.message } : state
  }
  if (state.request) {
    return state
  }

  const current = state.error ? initialState : state
  switch (action.type) {
    case 'digit':
      return inputDigit(current, action.digit)
    case 'decimal':
      return inputDecimal(current)
    case 'backspace':
      return backspace(current)
    case 'operator':
      return applyOperator(current, action.operation)
    case 'unary':
      return applyUnary(current, action.operation)
    case 'equals':
      return applyEquals(current)
  }
}

export function displayValue(state: State): string {
  if (state.error) {
    return state.error
  }
  if (state.entry !== '') {
    return withMinusSign(state.entry)
  }
  if (state.operand !== null) {
    return formatNumber(state.operand)
  }
  if (state.pending) {
    return formatNumber(state.pending.left)
  }
  return '0'
}

export function isLoading(state: State): boolean {
  return state.request !== null
}

function startEntry(state: State): State {
  return state.pending ? { ...state, operand: null } : { ...state, operand: null, expression: '' }
}

function typedValue(entry: string): number | null {
  return entry === '' || entry === '-' ? null : Number(entry)
}

function currentValue(state: State): number | null {
  return typedValue(state.entry) ?? state.operand
}

function inputDigit(state: State, digit: string): State {
  const next = state.entry === '' ? startEntry(state) : state
  if (next.entry === '0' || next.entry === '-0') {
    return { ...next, entry: next.entry.slice(0, -1) + digit }
  }
  if (next.entry.replace(/[-.]/g, '').length >= MAX_DIGITS) {
    return next
  }
  return { ...next, entry: next.entry + digit }
}

function inputDecimal(state: State): State {
  if (state.entry.includes('.')) {
    return state
  }
  const next = state.entry === '' ? startEntry(state) : state
  const whole = next.entry === '' || next.entry === '-' ? `${next.entry}0` : next.entry
  return { ...next, entry: `${whole}.` }
}

function backspace(state: State): State {
  return state.entry === '' ? state : { ...state, entry: state.entry.slice(0, -1) }
}

function applyOperator(state: State, operation: BinaryOperation): State {
  const value = currentValue(state)
  if (value === null) {
    if (operation === 'subtract' && state.entry === '') {
      return { ...startEntry(state), entry: '-' }
    }
    if (state.pending) {
      return {
        ...state,
        entry: '',
        pending: { ...state.pending, operation },
        expression: describePending(state.pending.left, operation),
      }
    }
    return { ...state, entry: '' }
  }
  if (state.pending) {
    return startBinary(state, state.pending, value, operation)
  }
  return {
    ...state,
    entry: '',
    operand: null,
    pending: { left: value, operation },
    expression: describePending(value, operation),
  }
}

function applyEquals(state: State): State {
  const value = currentValue(state)
  if (!state.pending || value === null) {
    return state
  }
  return startBinary(state, state.pending, value, null)
}

function applyUnary(state: State, operation: UnaryOperation): State {
  const value = currentValue(state) ?? state.pending?.left ?? 0
  return {
    ...state,
    entry: '',
    operand: value,
    request: { operation, operands: [value] },
    chainOperation: null,
    expression: state.pending ? state.expression : `${describeUnary(operation, value)} =`,
  }
}

function startBinary(
  state: State,
  pending: Pending,
  right: number,
  chainOperation: BinaryOperation | null,
): State {
  return {
    ...state,
    entry: '',
    operand: right,
    request: { operation: pending.operation, operands: [pending.left, right] },
    chainOperation,
    expression: `${describePending(pending.left, pending.operation)} ${formatNumber(right)} =`,
  }
}

function resolve(state: State, request: CalculateRequest, value: number): State {
  const done: State = { ...state, request: null, chainOperation: null }
  if (request.operands.length === 1) {
    return { ...done, operand: value }
  }
  if (state.chainOperation) {
    return {
      ...done,
      operand: null,
      pending: { left: value, operation: state.chainOperation },
      expression: describePending(value, state.chainOperation),
    }
  }
  return { ...done, operand: value, pending: null }
}
