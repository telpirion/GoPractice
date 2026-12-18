---
id: 03-http-server
number: 3
title: Minimal HTTP Server and httptest
subtitle: Wiring http.ServeMux, configuring timeouts on http.Server, and testing handlers without sockets
group: Foundations
exercise: exercises/03-http-server
run: go run ./exercises/03-http-server
test: go test -v ./exercises/03-http-server
estimated_minutes: 10
tags: [net-http, httptest, testing, kata]
optional: false
---

## Goal

Stand up a tiny `net/http` server that echoes the requested `URL.Path`, and verify its status code, headers, and body using `net/http/httptest` without opening a network port (originally Kata 3).

## Core concepts

- **`http.HandlerFunc`:** Any function with signature `func(http.ResponseWriter, *http.Request)` can serve HTTP requests.
- **Explicit `http.ServeMux`:** Registering routes on a fresh `http.NewServeMux()` instead of the package-level `http.DefaultServeMux` keeps tests isolated and avoids exposing routes registered by third-party `init()` functions (such as `net/http/pprof`).
- **`http.Server` timeouts:** `http.ListenAndServe` uses a server with zero timeouts. Setting `ReadHeaderTimeout` protects even a tiny local server from slow-header stalls.
- **In-memory testing with `httptest`:** `httptest.NewRequest` creates an inbound server request and `httptest.NewRecorder` captures the written status, headers, and body directly in memory.

## Code walkthrough

Separating `newMux()` from `main()` lets the test exercise the exact same routing table the binary runs:

```go
func main() {
	srv := &http.Server{
		Addr:              "127.0.0.1:8000",
		Handler:           newMux(),
		ReadHeaderTimeout: 5 * time.Second,
	}
	log.Printf("Listening on http://%s", srv.Addr)
	log.Fatal(srv.ListenAndServe())
}

func handler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	fmt.Fprintf(w, "URL.Path = %q\n", r.URL.Path)
}
```

And the test invokes `newMux().ServeHTTP(rec, req)` directly:

```go
req := httptest.NewRequest(http.MethodGet, "/hello", nil)
rec := httptest.NewRecorder()
newMux().ServeHTTP(rec, req)

res := rec.Result()
defer res.Body.Close()
body, err := io.ReadAll(res.Body)
```

## What broke first (common pitfalls)

- **Deprecated `io/ioutil.ReadAll`:** The original test imported `io/ioutil`; in modern Go, `io.ReadAll` is the drop-in replacement.
- **Forgetting `Content-Type` on reflected input:** Setting `Content-Type: text/plain; charset=utf-8` and `X-Content-Type-Options: nosniff` prevents browsers from trying to MIME-sniff reflected paths as HTML.
- **Listening on `0.0.0.0` during local practice:** Binding explicitly to `127.0.0.1:8000` (rather than `:8000`) avoids exposing an unauthenticated practice server to the local network.
- **Not checking `res.StatusCode`:** Always assert the HTTP status alongside the body; `httptest.NewRecorder` defaults to `200`, which can mask an accidental error response if you only search for a short substring like `"URL"`.

## Run and test

```bash
go test -v ./exercises/03-http-server
go run ./exercises/03-http-server
# In a second terminal:
curl http://127.0.0.1:8000/hello
```

## Stretch exercises

1. Add a `GET /healthz` endpoint using Go 1.22's method-aware `http.ServeMux` routing (`mux.HandleFunc("GET /healthz", ...)`).
2. Return `405 Method Not Allowed` for non-`GET` requests and add a table-driven test.

## References

- [golang.cafe httptest example](https://golang.cafe/blog/golang-httptest-example.html)
