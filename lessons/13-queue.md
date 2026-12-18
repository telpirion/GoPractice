---
id: 13-queue
concept_id: C04
number: 13
title: Building a Generic Queue
subtitle: Implementing a FIFO queue with Enqueue, Dequeue, Peek, and clean backing-array handling
group: Algorithms & Text
exercise: exercises/13-queue
run: go test -v ./exercises/13-queue
test: go test -v ./exercises/13-queue
estimated_minutes: 12
tags: [data-structures, queue, generics, slices]
optional: false
status: todo
---

## Goal

Implement a generic first-in, first-out (FIFO) `Queue[T]` in `exercises/13-queue/queue.go` with `Enqueue`, `Dequeue`, `Peek`, `Len`, and `IsEmpty`.

## TODO checklist

1. Implement `Queue[T]` in `exercises/13-queue/queue.go` using only the Go standard library (think about how `q = q[1:]` behaves over many enqueues and dequeues).
2. Remove `t.Skip(...)` in `exercises/13-queue/queue_test.go` and add interleaved enqueue/dequeue tests (including emptying and refilling the queue).
3. Run `go test -race -v ./exercises/13-queue` until green.
4. Replace these placeholder notes with your own **Core concepts**, **Code walkthrough**, and **What broke first** sections.
5. Add 5 quiz questions in `docs/data/questions_13-queue.json`, set `status: ready`, run `make all`, and update `study-guide-template/CURRICULUM.md`.

## Contract to implement

- `Enqueue(v T)` appends `v` to the back of the queue.
- `Dequeue() (T, bool)` removes and returns the front element, or `(zero, false)` when empty.
- `Peek() (T, bool)` inspects the front element without removing it.
- `Len() int` and `IsEmpty() bool` report the current size.

## Run and test

```bash
go test -v ./exercises/13-queue
```

## Stretch exercises

1. Re-implement `Queue[T]` as a circular ring buffer (or using two stacks) so `cap` does not grow forever during long-running enqueue/dequeue workloads.
