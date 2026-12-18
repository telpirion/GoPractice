---
id: 16-quicksort
concept_id: D02
number: 16
title: Quicksort
subtitle: In-place divide-and-conquer sorting, Lomuto versus Hoare partitioning, and pivot choice
group: Algorithms & Text
exercise: exercises/16-quicksort
run: go test -v ./exercises/16-quicksort
test: go test -v ./exercises/16-quicksort
estimated_minutes: 15
tags: [algorithms, sorting, divide-and-conquer, generics]
optional: false
status: todo
---

## Goal

Implement in-place generic `Sort[T cmp.Ordered](items []T)` using quicksort in `exercises/16-quicksort/quicksort.go`.

## TODO checklist

1. Implement `Sort` and a partition helper in `exercises/16-quicksort/quicksort.go` (watch out for empty/1-element slices and all-equal inputs).
2. Remove `t.Skip(...)` in `exercises/16-quicksort/quicksort_test.go` and compare against `slices.Sort` on larger or randomized slices.
3. Run `go test -race -v ./exercises/16-quicksort` until green.
4. Fill in **Core concepts** (including average `O(n log n)` vs. worst-case `O(n^2)` pivot behavior), **Code walkthrough**, and **What broke first**.
5. Add 5 quiz questions in `docs/data/questions_16-quicksort.json`, set `status: ready`, run `make all`, and update `study-guide-template/CURRICULUM.md`.

## Run and test

```bash
go test -v ./exercises/16-quicksort
```

## Stretch exercises

1. Add median-of-three pivot selection (or randomized pivot) and benchmark against already-sorted input with `go test -bench`.
