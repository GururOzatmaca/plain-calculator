package calculator

import (
	"errors"
	"math"
)

var (
	ErrUnknownOperation = errors.New("unknown operation")
	ErrOperandCount     = errors.New("wrong number of operands")
	ErrDivisionByZero   = errors.New("division by zero")
	ErrNegativeSqrt     = errors.New("square root of a negative number")
	ErrNotFinite        = errors.New("result is undefined or too large")
)

type operation struct {
	operandCount int
	run          func(x []float64) (float64, error)
}

var operations = map[string]operation{
	"add":      {2, add},
	"subtract": {2, subtract},
	"multiply": {2, multiply},
	"divide":   {2, divide},
	"power":    {2, power},
	"sqrt":     {1, sqrt},
	"percent":  {1, percent},
}

func Calculate(op string, operands []float64) (float64, error) {
	o, ok := operations[op]
	if !ok {
		return 0, ErrUnknownOperation
	}
	if len(operands) != o.operandCount {
		return 0, ErrOperandCount
	}

	result, err := o.run(operands)
	if err != nil {
		return 0, err
	}
	if math.IsNaN(result) || math.IsInf(result, 0) {
		return 0, ErrNotFinite
	}
	return result, nil
}

func add(x []float64) (float64, error) {
	return x[0] + x[1], nil
}

func subtract(x []float64) (float64, error) {
	return x[0] - x[1], nil
}

func multiply(x []float64) (float64, error) {
	return x[0] * x[1], nil
}

func divide(x []float64) (float64, error) {
	if x[1] == 0 {
		return 0, ErrDivisionByZero
	}
	return x[0] / x[1], nil
}

func power(x []float64) (float64, error) {
	return math.Pow(x[0], x[1]), nil
}

func sqrt(x []float64) (float64, error) {
	if x[0] < 0 {
		return 0, ErrNegativeSqrt
	}
	return math.Sqrt(x[0]), nil
}

func percent(x []float64) (float64, error) {
	return x[0] / 100, nil
}
