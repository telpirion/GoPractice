---
id: 12-stack
concept_id: C03
number: 12
title: Building a Generic Stack
subtitle: Implementing a LIFO stack with Push, Pop, Peek, and Go generics
group: Algorithms & Text
exercise: exercises/12-stack
run: go test -v ./exercises/12-stack
test: go test -v ./exercises/12-stack
estimated_minutes: 10
tags: [data-structures, stack, generics, slices]
optional: false
status: todo
---

## Goal

Implement a generic last-in, first-out (LIFO) `Stack[T]` in `exercises/12-stack/stack.go` with `Push`, `Pop`, `Peek`, `Len`, and `IsEmpty`.

## TODO checklist

1. Implement `Stack[T]` in `exercises/12-stack/stack.go` using only the Go standard library.
2. Remove the `t.Skip(...)` line in `exercises/12-stack/stack_test.go` and add any extra edge-case tests you want (for example, a stack of strings or pointers).
3. Run `go test -race -v ./exercises/12-stack` until green.
4. Replace these placeholder notes with your own **Core concepts**, **Code walkthrough**, and **What broke first** sections.
5. Add 5 quiz questions in `docs/data/questions_12-stack.json`, change `status: todo` to `status: ready`, run `make all`, and update `study-guide-template/CURRICULUM.md`.

## Contract to implement

- `Push(v T)` adds `v` to the top in amortized `O(1)` time.
- `Pop() (T, bool)` removes and returns the top value in `O(1)` time, or `(zero, false)` when empty.
- `Peek() (T, bool)` returns the top value without removing it, or `(zero, false)` when empty.
- `Len() int` and `IsEmpty() bool` run in `O(1)` time.

## Run and test

```bash
go test -v ./exercises/12-stack
```

## Stretch exercises

1. Write a helper `IsBalanced(s string) bool` using `Stack[rune]` to validate matching `()`, `[]`, and `{}` brackets.
