---
id: 14-binary-search-tree
concept_id: C06
number: 14
title: Binary Search Tree (BST)
subtitle: Implementing Insert, Contains, Delete (leaf, 1-child, 2-child), and in-order traversal
group: Algorithms & Text
exercise: exercises/14-binary-search-tree
run: go test -v ./exercises/14-binary-search-tree
test: go test -v ./exercises/14-binary-search-tree
estimated_minutes: 20
tags: [data-structures, trees, bst, generics]
optional: false
status: todo
---

## Goal

Implement a generic binary search tree `Tree[T cmp.Ordered]` in `exercises/14-binary-search-tree/bst.go` supporting `Insert`, `Contains`, `Delete`, and `InOrder`.

## TODO checklist

1. Define your internal `node[T]` struct and implement `Insert`, `Contains`, `Delete`, and `InOrder` in `exercises/14-binary-search-tree/bst.go`.
2. Double-check all three `Delete` cases (leaf, one child, two children) plus deleting the root node and deleting from an empty tree.
3. Remove `t.Skip(...)` in `exercises/14-binary-search-tree/bst_test.go` and add extra tests for single-node root deletion and one-child left vs. right deletion.
4. Run `go test -race -v ./exercises/14-binary-search-tree` until green.
5. Fill in **Core concepts**, **Code walkthrough**, and **What broke first**, add `docs/data/questions_14-binary-search-tree.json`, set `status: ready`, run `make all`, and update `study-guide-template/CURRICULUM.md`.

## Run and test

```bash
go test -v ./exercises/14-binary-search-tree
```

## Stretch exercises

1. Add `PreOrder()`, `PostOrder()`, and `LevelOrder()` (BFS) traversals.
2. Add `Height() int` and `Min() (T, bool)` / `Max() (T, bool)`.
