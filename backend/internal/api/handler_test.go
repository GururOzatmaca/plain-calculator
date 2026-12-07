package api_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/GururOzatmaca/plain-calculator/backend/internal/api"
)

type response struct {
	Result *float64 `json:"result"`
	Error  *struct {
		Code    string `json:"code"`
		Message string `json:"message"`
	} `json:"error"`
}

func TestCalculate(t *testing.T) {
	tests := []struct {
		name       string
		body       string
		wantStatus int
		wantResult float64
		wantCode   string
	}{
		{name: "add", body: `{"operation":"add","operands":[2,3]}`, wantStatus: 200, wantResult: 5},
		{name: "divide", body: `{"operation":"divide","operands":[10,4]}`, wantStatus: 200, wantResult: 2.5},
		{name: "power", body: `{"operation":"power","operands":[2,10]}`, wantStatus: 200, wantResult: 1024},
		{name: "sqrt", body: `{"operation":"sqrt","operands":[9]}`, wantStatus: 200, wantResult: 3},
		{name: "percent", body: `{"operation":"percent","operands":[28]}`, wantStatus: 200, wantResult: 0.28},
		{name: "division by zero", body: `{"operation":"divide","operands":[1,0]}`, wantStatus: 422, wantCode: "DIVISION_BY_ZERO"},
		{name: "sqrt of negative", body: `{"operation":"sqrt","operands":[-4]}`, wantStatus: 422, wantCode: "NEGATIVE_SQRT"},
		{name: "result overflow", body: `{"operation":"power","operands":[10,400]}`, wantStatus: 422, wantCode: "RESULT_NOT_FINITE"},
		{name: "unknown operation", body: `{"operation":"modulo","operands":[1,2]}`, wantStatus: 400, wantCode: "UNKNOWN_OPERATION"},
		{name: "missing operation", body: `{"operands":[1,2]}`, wantStatus: 400, wantCode: "UNKNOWN_OPERATION"},
		{name: "wrong operand count", body: `{"operation":"add","operands":[1]}`, wantStatus: 400, wantCode: "INVALID_OPERAND_COUNT"},
		{name: "missing operands", body: `{"operation":"add"}`, wantStatus: 400, wantCode: "INVALID_OPERAND_COUNT"},
		{name: "null operand", body: `{"operation":"divide","operands":[1,null]}`, wantStatus: 400, wantCode: "INVALID_OPERAND"},
		{name: "malformed JSON", body: `{"operation":`, wantStatus: 400, wantCode: "INVALID_JSON"},
		{name: "empty body", body: ``, wantStatus: 400, wantCode: "INVALID_JSON"},
		{name: "operand as string", body: `{"operation":"add","operands":["2",3]}`, wantStatus: 400, wantCode: "INVALID_JSON"},
		{name: "operand out of float range", body: `{"operation":"add","operands":[1e400,1]}`, wantStatus: 400, wantCode: "INVALID_JSON"},
		{name: "unknown field", body: `{"operation":"add","operands":[1,2],"extra":true}`, wantStatus: 400, wantCode: "INVALID_JSON"},
		{name: "trailing data", body: `{"operation":"add","operands":[1,2]} {}`, wantStatus: 400, wantCode: "INVALID_JSON"},
		{name: "body too large", body: `{"operation":"add",` + strings.Repeat(" ", 2000) + `"operands":[1,2]}`, wantStatus: 413, wantCode: "BODY_TOO_LARGE"},
		{name: "body too large after a valid object", body: `{"operation":"add","operands":[1,2]}` + strings.Repeat(" ", 2000), wantStatus: 413, wantCode: "BODY_TOO_LARGE"},
	}

	handler := api.NewHandler("")

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodPost, "/api/v1/calculate", strings.NewReader(tt.body))
			rec := httptest.NewRecorder()

			handler.ServeHTTP(rec, req)

			if rec.Code != tt.wantStatus {
				t.Fatalf("status = %d, want %d, body = %s", rec.Code, tt.wantStatus, rec.Body)
			}
			if got := rec.Header().Get("Content-Type"); got != "application/json" {
				t.Errorf("Content-Type = %q, want application/json", got)
			}

			var resp response
			if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
				t.Fatalf("response is not valid JSON: %v", err)
			}

			if tt.wantCode == "" {
				if resp.Result == nil || *resp.Result != tt.wantResult {
					t.Errorf("result = %v, want %v", resp.Result, tt.wantResult)
				}
				return
			}
			if resp.Error == nil || resp.Error.Code != tt.wantCode {
				t.Errorf("error = %+v, want code %s", resp.Error, tt.wantCode)
			}
		})
	}
}

func TestCalculateRejectsWrongMethod(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/v1/calculate", nil)
	rec := httptest.NewRecorder()

	api.NewHandler("").ServeHTTP(rec, req)

	if rec.Code != http.StatusMethodNotAllowed {
		t.Errorf("status = %d, want %d", rec.Code, http.StatusMethodNotAllowed)
	}
}

func TestHealth(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/healthz", nil)
	rec := httptest.NewRecorder()

	api.NewHandler("").ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", rec.Code, http.StatusOK)
	}
	if got := strings.TrimSpace(rec.Body.String()); got != `{"status":"ok"}` {
		t.Errorf("body = %s, want {\"status\":\"ok\"}", got)
	}
}

func TestServesStaticFiles(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "index.html"), []byte("<h1>calculator</h1>"), 0o644); err != nil {
		t.Fatal(err)
	}
	req := httptest.NewRequest(http.MethodGet, "/", nil)
	rec := httptest.NewRecorder()

	api.NewHandler(dir).ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", rec.Code, http.StatusOK)
	}
	if !strings.Contains(rec.Body.String(), "<h1>calculator</h1>") {
		t.Errorf("body = %s, want index.html contents", rec.Body)
	}
}
