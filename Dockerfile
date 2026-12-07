FROM golang:1.27.4-alpine@sha256:70bd7ddea8b6cbe5d6943cde279d6b67feb10cc924fb9100d1d8757c1575b280 AS go-base
WORKDIR /src
COPY backend/ ./

FROM go-base AS backend-dev
RUN --mount=type=cache,target=/root/.cache/go-build \
    go build -o /bin/server ./cmd/server
EXPOSE 8080
CMD ["/bin/server"]

FROM go-base AS backend-build
RUN --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/server ./cmd/server

FROM go-base AS backend-test
RUN --mount=type=cache,target=/root/.cache/go-build \
    mkdir -p /out && \
    go vet ./... && \
    go test -coverprofile=/out/coverage.out ./... && \
    go tool cover -func=/out/coverage.out > /out/coverage.txt && \
    go tool cover -html=/out/coverage.out -o /out/coverage.html

FROM node:26.14.0-alpine@sha256:454d0b047f8c94058fee4e5c4c05c6ff84eb61989321c334cbb6f343f295a9eb AS frontend-deps
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./

FROM frontend-deps AS frontend-dev
RUN mkdir -p node_modules/.vite && chmod 777 node_modules/.vite
EXPOSE 5173
CMD ["npx", "vite", "--host", "0.0.0.0", "--port", "5173", "--strictPort"]

FROM frontend-deps AS frontend-build
RUN npm run build

FROM frontend-deps AS frontend-test
RUN npm run lint && npm run coverage

FROM scratch AS test
COPY --from=backend-test /out/ /backend/
COPY --from=frontend-test /app/coverage/ /frontend/

FROM gcr.io/distroless/static-debian13:nonroot@sha256:8ce6dd87e9823c5b48dcfb2c8604714ccb351ce59607327bcc4957448da279b5 AS runtime
COPY --from=backend-build /out/server /server
COPY --from=frontend-build /app/dist /static
ENV STATIC_DIR=/static
EXPOSE 8080
USER nonroot:nonroot
ENTRYPOINT ["/server"]
