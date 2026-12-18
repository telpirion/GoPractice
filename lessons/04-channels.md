---
id: 04-channels
number: 4
title: Ping-Ponging Messages with Channels
subtitle: Coordinating two goroutines with unbuffered channels, directional types, and clean shutdown
group: Concurrency & CLI
exercise: exercises/04-channels
run: go run ./exercises/04-channels
test: go test -race -v ./exercises/04-channels
estimated_minutes: 15
tags: [goroutines, channels, concurrency, kata]
optional: false
---

## Goal

Take a string and emit each character in order by passing the current index back and forth between two goroutines (`c1` and `c2`) over unbuffered channels (originally Kata 4).

## Core concepts

- **Unbuffered channels synchronize:** A send (`ch <- v`) on `make(chan int)` blocks until another goroutine receives (`<-ch`). That rendezvous guarantee is what keeps `c1` and `c2` strictly alternating without needing a mutex.
- **Directional channel parameters:** Writing `in <-chan int` and `other chan<- int` makes the compiler enforce which goroutine reads and which writes (and only senders may call `close`).
- **The sender closes the channel:** Closing a channel from a receiver or from two competing senders risks a panic (`send on closed channel` or `close of closed channel`). Here, each worker owns the send side of `other`, and a separate coordinator closes `out` only after `wg.Wait()` returns.
- **Runes vs. bytes:** Indexing a `string` directly (`message[i]`) yields raw UTF-8 bytes, splitting multi-byte characters like `'é'` in half. Converting to `[]rune(message)` handles Unicode code points cleanly.

## Code walkthrough

`relay` loops with `for i := range in`, which stops automatically when `in` is closed:

```go
func relay(runes []rune, name string, in <-chan int, other chan<- int, out chan<- string, wg *sync.WaitGroup) {
	defer wg.Done()

	for i := range in {
		if i >= len(runes) {
			// Signal the peer to stop; we are the sole sender on other.
			close(other)
			return
		}
		out <- fmt.Sprintf("%s: %c", name, runes[i])
		other <- i + 1
	}
}
```

In `passMessagesBetweenGoroutines`, an empty input returns `nil` right away. Otherwise, `main` launches both workers plus a small closer goroutine (`wg.Wait(); close(out)`), sends `0` into `c1`, and ranges over `out` to collect the lines in a deterministic `[]string`.

## What broke first (common pitfalls)

- **Spinning forever on a closed channel:** The original loop wrote `for { if i, ok := <-c; ok { ... } }` with no `else` branch. Receiving from a closed channel never blocks -- it immediately returns `(0, false)` forever, pinning a CPU core and leaking the peer goroutine. Using `for i := range in` eliminates that bug completely.
- **Closing a shared output channel from inside a worker:** When `c1` and `c2` both called `close(p)` (or closed `c` while the other exited), the second `close` would panic. Letting a single goroutine call `close(out)` after `wg.Wait()` guarantees `out` closes once, after every send has finished.
- **Testing without assertions:** Returning `[]string` from `passMessagesBetweenGoroutines` lets `TestPassMessagesBetweenGoroutines` verify exact alternation for empty, single-rune, even, odd, and multi-byte UTF-8 inputs under `-race`.

## Run and test

```bash
go test -race -v ./exercises/04-channels
go run ./exercises/04-channels
```

## Stretch exercises

1. Generalize the relay to `N` goroutines arranged in a ring (`channels[i]` sends to `channels[(i+1)%N]`).
2. Add a `context.Context` parameter and cancel partway through a long string without leaking goroutines.
