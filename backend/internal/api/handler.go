package api

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"

	"github.com/GururOzatmaca/plain-calculator/backend/internal/calculator"
)

const maxBodyBytes = 1024

type calculateRequest struct {
	Operation string     `json:"operation"`
	Operands  []*float64 `json:"operands"`
}

type calculateResponse struct {
	Result float64 `json:"result"`
}

func NewHandler(staticDir string) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/v1/calculate", handleCalculate)
	mux.HandleFunc("GET /healthz", handleHealth)
	if staticDir != "" {
		mux.Handle("GET /", http.FileServer(http.Dir(staticDir)))
	}
	return mux
}

func handleCalculate(w http.ResponseWriter, r *http.Request) {
	req, err := decodeRequest(w, r)
	if err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			writeError(w, http.StatusRequestEntityTooLarge, "BODY_TOO_LARGE", fmt.Sprintf("request body must not exceed %d bytes", maxBodyBytes))
			return
		}
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "invalid JSON: "+err.Error())
		return
	}

	operands, ok := toNumbers(req.Operands)
	if !ok {
		writeError(w, http.StatusBadRequest, "INVALID_OPERAND", "operands must be numbers, not null")
		return
	}

	result, err := calculator.Calculate(req.Operation, operands)
	if err != nil {
		writeCalculatorError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, calculateResponse{Result: result})
}

func handleHealth(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func decodeRequest(w http.ResponseWriter, r *http.Request) (calculateRequest, error) {
	var req calculateRequest
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBodyBytes))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&req); err != nil {
		return req, err
	}
	if err := dec.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			return req, err
		}
		return req, errors.New("body must contain a single JSON object")
	}
	return req, nil
}

func toNumbers(in []*float64) ([]float64, bool) {
	out := make([]float64, len(in))
	for i, v := range in {
		if v == nil {
			return nil, false
		}
		out[i] = *v
	}
	return out, true
}
