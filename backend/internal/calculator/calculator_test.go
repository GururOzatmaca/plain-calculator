package calculator_test

import (
	"errors"
	"math"
	"testing"

	"github.com/GururOzatmaca/plain-calculator/backend/internal/calculator"
)

func TestCalculate(t *testing.T) {
	tests := []struct {
		name     string
		op       string
		operands []float64
		want     float64
		wantErr  error
	}{
		{name: "add", op: "add", operands: []float64{2, 3}, want: 5},
		{name: "add negatives", op: "add", operands: []float64{-2, -3}, want: -5},
		{name: "add overflow", op: "add", operands: []float64{math.MaxFloat64, math.MaxFloat64}, wantErr: calculator.ErrNotFinite},
		{name: "subtract", op: "subtract", operands: []float64{5, 8}, want: -3},
		{name: "multiply", op: "multiply", operands: []float64{4, 2.5}, want: 10},
		{name: "divide", op: "divide", operands: []float64{10, 4}, want: 2.5},
		{name: "divide zero numerator", op: "divide", operands: []float64{0, 5}, want: 0},
		{name: "divide by zero", op: "divide", operands: []float64{1, 0}, wantErr: calculator.ErrDivisionByZero},
		{name: "power", op: "power", operands: []float64{2, 10}, want: 1024},
		{name: "power negative exponent", op: "power", operands: []float64{2, -1}, want: 0.5},
		{name: "power overflow", op: "power", operands: []float64{10, 400}, wantErr: calculator.ErrNotFinite},
		{name: "power zero to negative", op: "power", operands: []float64{0, -1}, wantErr: calculator.ErrNotFinite},
		{name: "power negative base fractional exponent", op: "power", operands: []float64{-8, 0.5}, wantErr: calculator.ErrNotFinite},
		{name: "sqrt", op: "sqrt", operands: []float64{9}, want: 3},
		{name: "sqrt zero", op: "sqrt", operands: []float64{0}, want: 0},
		{name: "sqrt negative", op: "sqrt", operands: []float64{-1}, wantErr: calculator.ErrNegativeSqrt},
		{name: "percent", op: "percent", operands: []float64{28}, want: 0.28},
		{name: "percent negative", op: "percent", operands: []float64{-50}, want: -0.5},
		{name: "unknown operation", op: "modulo", operands: []float64{1, 2}, wantErr: calculator.ErrUnknownOperation},
		{name: "empty operation", op: "", operands: []float64{1, 2}, wantErr: calculator.ErrUnknownOperation},
		{name: "too few operands", op: "add", operands: []float64{1}, wantErr: calculator.ErrOperandCount},
		{name: "too many operands", op: "sqrt", operands: []float64{4, 9}, wantErr: calculator.ErrOperandCount},
		{name: "no operands", op: "divide", operands: nil, wantErr: calculator.ErrOperandCount},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := calculator.Calculate(tt.op, tt.operands)
			if !errors.Is(err, tt.wantErr) {
				t.Fatalf("error = %v, want %v", err, tt.wantErr)
			}
			if got != tt.want {
				t.Errorf("result = %v, want %v", got, tt.want)
			}
		})
	}
}
