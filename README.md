# plain-calculator

A full-stack calculator: a React + TypeScript frontend that sends every calculation to a Go REST service.

## Requirements

- Docker with Compose v2.22+
- `make` (preinstalled on most systems; macOS: `xcode-select --install`, Ubuntu: `sudo apt install make`, Windows: use WSL)

No Go or Node installation is needed. All build, test and run steps use pinned containers (Go 1.27.4, Node 26.14).

## Run

```bash
make start
```

Open http://localhost:8080. One container serves both the frontend and the API.

## Development

- `make dev`: live reload at http://localhost:5173. The frontend and backend run in separate containers, and Vite forwards API calls to the backend. Stop it with `make stop`.
- `make test`: runs all tests and writes the coverage reports.

## API

`POST /api/v1/calculate`

```json
{ "operation": "divide", "operands": [10, 4] }
```

| Operation | Operands | Result |
|---|---|---|
| `add`, `subtract`, `multiply`, `divide`, `power` | 2 | `a op b` |
| `sqrt` | 1 | `√a` |
| `percent` | 1 | `a / 100` |

Success returns `200` with `{ "result": 2.5 }`. Errors return a machine-readable `code` and a human-readable `message`:

```json
{ "error": { "code": "DIVISION_BY_ZERO", "message": "division by zero" } }
```

| Status | Codes | Meaning |
|---|---|---|
| 400 | `INVALID_JSON`, `UNKNOWN_OPERATION`, `INVALID_OPERAND_COUNT`, `INVALID_OPERAND` | The request is malformed |
| 413 | `BODY_TOO_LARGE` | The body exceeds 1 KB |
| 422 | `DIVISION_BY_ZERO`, `NEGATIVE_SQRT`, `RESULT_NOT_FINITE` | The request is valid but the math is impossible |

`GET /healthz` returns `{ "status": "ok" }`.

Examples against `make start`:

```bash
curl -X POST localhost:8080/api/v1/calculate -d '{"operation":"power","operands":[2,10]}'
# {"result":1024}

curl -X POST localhost:8080/api/v1/calculate -d '{"operation":"divide","operands":[1,0]}'
# {"error":{"code":"DIVISION_BY_ZERO","message":"division by zero"}}

curl -X POST localhost:8080/api/v1/calculate -d '{"operation":"add","operands":[1,null]}'
# {"error":{"code":"INVALID_OPERAND","message":"operands must be numbers, not null"}}
```

## Tests and coverage

`make test` runs `go vet`, the Go tests, the frontend linter and the Vitest suite. The reports open from `coverage/backend/coverage.html` and `coverage/frontend/index.html`. CI runs the same command on pushes to `main` and on pull requests, and attaches the reports to each run.

| Layer | Statements | Branches |
|---|---|---|
| Backend: `internal/calculator` | 100% | n/a |
| Backend: `internal/api` | 98% | n/a |
| Frontend | 99% | 95% |

`cmd/server` is untested on purpose: it only wires tested packages together and handles OS signals.

## Design decisions

- **The frontend never does arithmetic.** It sends each step to the backend, as the assignment specifies.
- **One endpoint with an operation registry.** Adding an operation is one registry entry and its function in `calculator.go`. Per-operation endpoints would duplicate validation.
- **400 vs 422.** A malformed request and impossible math are different failures, so clients can tell them apart.
- **Strict input handling.** Unknown fields, trailing data, `null` operands and bodies over 1 KB are rejected. The server sets read and write timeouts and shuts down gracefully.
- **Go standard library only.** Go's built-in method-aware router handles routing, so no framework is needed.
- **Immediate-execution keypad.** `2 + 3 ×` evaluates left to right like a handheld calculator, with no operator precedence. `%` divides the current number by 100, so 28% of 78 is `78 × 28 % =`.
- **`float64` with 15 significant digits on display.** `0.1 + 0.2` shows `0.3`. Infinite or undefined results are rejected rather than returned.
- **Pure state logic.** The keypad state machine (`frontend/src/calculator`) has no React and no network code, so it is tested with plain input and output.
- **Friendly error text.** The frontend maps backend error codes to readable messages and falls back to a generic one.
- **Single production image.** Go serves the built frontend and the API from one origin, so there is no CORS. The runtime image is distroless, non-root and about 10 MB.
- **Pinned toolchain.** Base images are pinned by version and digest, CI actions by commit, and npm packages by lockfile.

## Project structure

```text
backend/
  cmd/server/            entry point: config, timeouts, graceful shutdown
  internal/calculator/   operations and their validation
  internal/api/          HTTP handlers, JSON decoding, error mapping
frontend/src/
  api/                   backend client and error messages
  calculator/            keypad state machine, formatting, key mapping
  components/            Calculator, Display, Keypad, ThemeToggle
```

With more screens, the frontend would move to feature folders (`features/<name>/` with its own components, logic and API code) plus a shared `components/` folder.

## Assumptions and limits

- No expression parsing or parentheses. Each step is a single operation.
- No client-side request timeout. `C` cancels a pending request, and the server enforces its own timeouts.
