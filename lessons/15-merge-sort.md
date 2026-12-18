---
id: 15-merge-sort
concept_id: D01
number: 15
title: Merge Sort
subtitle: Divide-and-conquer sorting with stable O(n log n) worst-case time and O(n) auxiliary space
group: Algorithms & Text
exercise: exercises/15-merge-sort
run: go test -v ./exercises/15-merge-sort
test: go test -v ./exercises/15-merge-sort
estimated_minutes: 15
tags: [algorithms, sorting, divide-and-conquer, generics]
optional: false
status: todo
---

## Goal

Implement a non-mutating generic `Sort[T cmp.Ordered](items []T) []T` using merge sort in `exercises/15-merge-sort/mergesort.go`.

## TODO checklist

1. Implement `Sort` and a `merge` helper in `exercises/15-merge-sort/mergesort.go` (do not mutate the caller's input slice).
2. Keep the sort stable by choosing from the left half when `left[i] <= right[j]`.
3. Remove `t.Skip(...)` in `exercises/15-merge-sort/mergesort_test.go` and add any extra tests (such as strings or a randomized comparison against `slices.Sort`).
4. Run `go test -race -v ./exercises/15-merge-sort` until green.
5. Fill in **Core concepts**, **Code walkthrough**, and **What broke first**, add `docs/data/questions_15-merge-sort.json`, set `status: ready`, run `make all`, and update `study-guide-template/CURRICULUM.md`.

## Run and test

```bash
go test -v ./exercises/15-merge-sort
```

## Stretch exercises

1. Add a `SortFunc[T any](items []T, cmp func(a, b T) int) []T` variant and write a test proving stability on structs with equal keys.
