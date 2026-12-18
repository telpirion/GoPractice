.PHONY: all build vet test guide check-guide serve-guide build-prodneutral test-prodneutral clean

all: guide vet test build

build:
	go build ./...

vet:
	go vet ./...

test:
	go test -count=1 -race ./...

guide:
	python3 scripts/build-guide.py

check-guide:
	python3 scripts/build-guide.py --check

serve-guide:
	python3 -m http.server 8000 --bind 127.0.0.1 --directory docs

# Isolated Google Cloud SDK module (requires network on first run to fetch modules)
build-prodneutral:
	cd prodneutral && go build ./...

# Requires live Google Cloud credentials (ADC or GOOGLE_APPLICATION_CREDENTIALS)
test-prodneutral:
	cd prodneutral && go test -v ./...

clean:
	rm -rf bin/ coverage.out
