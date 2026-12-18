---
id: cheat-sheet
number: 0
title: Go Practice Quick Reference
subtitle: Fast open-notes lookup sheet for file I/O, JSON, HTTP, concurrency primitives, and testing
group: Reference
exercise: exercises
run: make all
test: make test
estimated_minutes: 5
tags: [reference, cheat-sheet, idioms]
optional: false
---

## How to pick a concurrency primitive

| What you need | Reach for | Avoid |
| :--- | :--- | :--- |
| Guard a shared slice, map, or struct | `sync.Mutex` (with `defer mu.Unlock()`) | Unlocked reads/writes (fails `-race`) |
| Wait for `N` goroutines to finish | `sync.WaitGroup` (`Add` *before* `go`) | Busy spin-loop `for count > 0 {}` |
| Hand off values / synchronize two goroutines | Unbuffered `chan T` | Closing from a receiver or two senders |
| Cap concurrent file reads or RPCs | Buffered semaphore `make(chan struct{}, N)` | Unbounded `go` per item in huge trees |
| Wait until a complex predicate becomes true | `sync.Cond` inside a **`for` loop** | `if !ready { cond.Wait() }` |
| Cancel work or enforce a deadline | `context.Context` / `context.WithTimeout` | Ignoring timeouts on network calls |

## File I/O and permissions

- **Read whole small file:** `data, err := os.ReadFile(path)` (replaces `ioutil.ReadFile`).
- **Write whole small file:** `err := os.WriteFile(path, data, 0o644)` -- use octal permission bits, *not* `fs.ModeAppend` or `fs.ModeExclusive`.
- **Append without rewriting:** `os.OpenFile(path, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0o644)`.
- **Walk a directory tree:** `filepath.WalkDir(root, fn)` and return `filepath.SkipDir` to skip `.git`.
- **Never call `os.Chdir` inside helpers:** Pass paths explicitly so callers and tests stay concurrency-safe.

## JSON in four lines

- **Decode from `[]byte`:** `json.Unmarshal(raw, &dst)` (rejects trailing garbage; use `json.NewDecoder` for streams).
- **Guard `null` into a map:** If `data == nil { data = make(map[string]any) }` before assigning `data[k] = v`.
- **Pretty-print for git diffs:** `out, err := json.MarshalIndent(data, "", "  ")` plus a trailing `'\n'`.
- **Number precision:** Numbers decoded into `any` become `float64`; use structs or `decoder.UseNumber()` for exact 64-bit integers.

## HTTP and `httptest`

- Use an explicit `mux := http.NewServeMux()` instead of `http.DefaultServeMux`.
- Configure `&http.Server{Addr: "127.0.0.1:8000", Handler: mux, ReadHeaderTimeout: 5 * time.Second}` instead of bare `http.ListenAndServe`.
- Set `Content-Type` and `X-Content-Type-Options: nosniff` when writing responses derived from request input.
- Test handlers in memory with `httptest.NewRequest` + `httptest.NewRecorder` + `mux.ServeHTTP(rec, req)`, and read the body with `io.ReadAll(res.Body)` (after `defer res.Body.Close()`).

## Testing and `-race` commands

```bash
make all                          # Rebuild docs, vet, test -race, and build
make test                         # go test -count=1 -race ./...
go test -v ./exercises/04-channels
go test -run TestAppendLine ./exercises/01-file-io
go vet ./...
```

- Copy any writable `testdata/` fixture into `t.TempDir()` so `go test` never dirties `git status`.
- Use `t.Fatalf` when a prerequisite or error check fails and continuing would cause misleading errors; use `t.Errorf` when checking independent expectations inside a table-driven test loop.
- Always run concurrency tests with `-race` and `-count=1` (disables Go's test cache).

## Top gotchas caught in this repo

1. **Self-cycle on empty linked list `Add`:** Missing `return` after setting `l.Head = node`.
2. **Closed-channel spin-loop:** `for { if v, ok := <-ch; ok { ... } }` spins forever with no `else`; prefer `for v := range ch`.
3. **Locked early return:** Exiting `helloCustomer` on shutdown without `defer s.lock.Unlock()` deadlocks every other barber.
4. **Ignored function parameter:** `doDay2(resourceFile)` hardcoded `"resources/day2.txt"` until tested with a temp file.
5. **Escaping regex literals:** Wrap user search words in `regexp.QuoteMeta` before `regexp.Compile`, and compile once per term rather than once per file.
6. **Multi-byte UTF-8:** `message[i]` indexes bytes, not characters; convert to `[]rune(message)` when stepping by character.
