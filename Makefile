IMAGE := plain-calculator

.DEFAULT_GOAL := help
.PHONY: help dev start test stop

help:
	@echo "make dev    start frontend and backend with live reload  -> http://localhost:5173"
	@echo "make start  build and run the production image            -> http://localhost:8080"
	@echo "make test   run all tests, write coverage reports to ./coverage"
	@echo "make stop   stop the dev containers"

dev:
	HOST_UID=$$(id -u) HOST_GID=$$(id -g) docker compose up --build --watch --renew-anon-volumes

start:
	docker build -t $(IMAGE) .
	docker run --rm -p 8080:8080 $(IMAGE)

test:
	rm -rf coverage
	docker build --target test --progress=plain --no-cache-filter backend-test,frontend-test --output type=local,dest=coverage .

stop:
	docker compose down
