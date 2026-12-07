package api

import (
	"encoding/json"
	"errors"
	"net/http"

	"github.com/GururOzatmaca/plain-calculator/backend/internal/calculator"
)

type errorResponse struct {
	Error errorDetail `json:"error"`
}

type errorDetail struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

func writeCalculatorError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, calculator.ErrUnknownOperation):
		writeError(w, http.StatusBadRequest, "UNKNOWN_OPERATION", err.Error())
	case errors.Is(err, calculator.ErrOperandCount):
		writeError(w, http.StatusBadRequest, "INVALID_OPERAND_COUNT", err.Error())
	case errors.Is(err, calculator.ErrDivisionByZero):
		writeError(w, http.StatusUnprocessableEntity, "DIVISION_BY_ZERO", err.Error())
	case errors.Is(err, calculator.ErrNegativeSqrt):
		writeError(w, http.StatusUnprocessableEntity, "NEGATIVE_SQRT", err.Error())
	case errors.Is(err, calculator.ErrNotFinite):
		writeError(w, http.StatusUnprocessableEntity, "RESULT_NOT_FINITE", err.Error())
	default:
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "internal server error")
	}
}

func writeError(w http.ResponseWriter, status int, code, message string) {
	writeJSON(w, status, errorResponse{Error: errorDetail{Code: code, Message: message}})
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}
