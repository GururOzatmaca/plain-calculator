export type BinaryOperation = 'add' | 'subtract' | 'multiply' | 'divide' | 'power'

export type UnaryOperation = 'sqrt' | 'percent'

export type Operation = BinaryOperation | UnaryOperation

export type CalculateRequest =
  | { operation: BinaryOperation; operands: [number, number] }
  | { operation: UnaryOperation; operands: [number] }
