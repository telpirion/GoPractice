---
id: 08-callback-queue
number: 8
title: Concurrent Callback Queue
subtitle: Protecting shared slices with sync.Mutex, replacing busy spin-waits with sync.WaitGroup, and testing with -race
group: Concurrency & CLI
exercise: exercises/08-callback-queue
run: go run ./exercises/08-callback-queue
test: go test -race -v ./exercises/08-callback-queue
estimated_minutes: 12
tags: [concurrency, mutex, waitgroup, race-detector]
optional: false
---

## Goal

Build a small asynchronous `Queue` whose `Do(datum, fn)` method schedules work in a goroutine and runs a callback with the result, and whose `Close()` waits cleanly for every pending callback to finish (originally `concurrency/conc.go`).

## Core concepts

- **`sync.Mutex` protects shared state:** Go slices are *not* safe for concurrent append and pop. Guarding `q.ops` with a single `sync.Mutex` (and unlocking with `defer q.mu.Unlock()`) eliminates data races on the slice header and backing array.
- **`sync.WaitGroup` replaces spin-waiting:** Calling `q.wg.Add(1)` *before* launching `go q.execute()`, calling `defer q.wg.Done()` inside `execute()`, and calling `q.wg.Wait()` in `Close()` lets the Go scheduler park the waiting goroutine at 0% CPU until all work completes.
- **Avoid memory leaks in slice queues:** When popping `op := q.ops[0]`, setting `q.ops[0] = queueOperation{}` clears the `any` payload and closure pointer in the underlying backing array so the garbage collector can reclaim them right away.
- **Dependency injection for deterministic tests:** Adding an optional `work func() int` field lets `TestQueueRunsAllCallbacks` return `42` immediately instead of sleeping for random durations, while `main()` falls back to `fakeBlockingCall`.

## Code walkthrough

Notice `q.wg.Add(1)` happens *before* `go q.execute()` (never inside the new goroutine, where it could race with `q.wg.Wait()`), and `q.mu` is unlocked *before* running `workFn()` so workers actually run in parallel:

```go
func (q *Queue) Do(datum any, fn callbackFunc) {
	op := queueOperation{
		status: QueueStatus{Datum: datum},
		fn:     fn,
	}

	q.mu.Lock()
	q.ops = append(q.ops, op)
	q.wg.Add(1)
	q.mu.Unlock()

	go q.execute()
}

func (q *Queue) Close() {
	q.wg.Wait()
}
```

And in `fakeBlockingCall`, Go 1.20+ automatically seeds the top-level `math/rand` functions and makes them safe across goroutines.

## What broke first (common pitfalls)

- **Unsynchronized slice and counter mutations:** The original `Queue` updated `b.Queue` and `b.numOps` from multiple goroutines with no lock, which is undefined behavior under the Go memory model and fails immediately under `go test -race` (and can even return `nil` from `dequeue` and panic).
- **Busy spin-loop in `Close()`:** `for b.numOps > 0 {}` burns 100% of a CPU core and races on `b.numOps`. Under compiler optimizations, a non-synchronized read is not even guaranteed to observe updates from other goroutines.
- **Discarded `rand.NewSource(...)`:** Calling `rand.NewSource(time.Now().UnixNano())` without storing the result did nothing at all.
- **Reading `q.Queue` in `main()` while workers run:** Even printing a slice from `main()` while goroutines pop from it triggers a data race; wait for `q.Close()` (or hold the lock) first.

## Run and test

```bash
go test -race -v ./exercises/08-callback-queue
go run ./exercises/08-callback-queue
```

## Stretch exercises

1. Change `Queue` to return an error (or reject new work) if `Do` is called after `Close` has started.
2. Replace the mutex-guarded slice with a fixed pool of `N` worker goroutines reading from a buffered `chan queueOperation`. Compare the two designs.
