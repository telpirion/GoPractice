---
id: 05-linked-list
number: 5
title: Building a Singly Linked List
subtitle: Pointers, pointer receivers, iteration versus recursion, and head/tail edge cases
group: Algorithms & Text
exercise: exercises/05-linked-list
run: go run ./exercises/05-linked-list
test: go test -v ./exercises/05-linked-list
estimated_minutes: 12
tags: [data-structures, pointers, linked-list, kata]
optional: false
---

## Goal

Implement a singly linked list supporting `Add`, `Remove`, `Values`, and `Print` using pointers and pointer receivers (originally Kata 5).

## Core concepts

- **Pointer receivers (`func (l *LinkedList)`):** Because `Add` and `Remove` can change `l.Head`, they must take `*LinkedList`. A value receiver would mutate only a copy of the struct.
- **Zero value usability:** `var ll LinkedList` has `Head == nil`, which already represents a valid empty list -- no constructor function required.
- **Iteration over recursion in Go:** Go does not optimize tail calls. Walking a list with a `for` loop uses `O(1)` stack space instead of `O(n)` and is easier to read.
- **Unlinking removed nodes:** Setting `removed.Next = nil` before returning a removed node lets the caller inspect `removed.Datum` without accidentally holding references to the rest of the list (which keeps memory from being garbage-collected).

## Code walkthrough

| Operation | Time complexity | Space complexity |
| :--- | :--- | :--- |
| `Add` (append at tail) | `O(n)` | `O(1)` |
| `Remove` (by value) | `O(n)` | `O(1)` |
| `Values` | `O(n)` | `O(n)` |

`Remove` handles the three classic pointer cases in order -- empty list, removing the head, and removing a middle/tail (or missing) node:

```go
func (l *LinkedList) Remove(val any) *LinkedListNode {
	if l.Head == nil {
		return nil
	}
	if l.Head.Datum == val {
		removed := l.Head
		l.Head = removed.Next
		removed.Next = nil
		return removed
	}

	prev := l.Head
	for prev.Next != nil && prev.Next.Datum != val {
		prev = prev.Next
	}
	if prev.Next == nil {
		return nil
	}

	removed := prev.Next
	prev.Next = removed.Next
	removed.Next = nil
	return removed
}
```

## What broke first (common pitfalls)

- **Missing `return` in `Add` created a self-cycle:** The original code wrote:
  ```go
  if l.Head == nil {
      l.Head = &ln
  }
  tail := iterateToEnd(l.Head, nil)
  tail.Next = &ln
  ```
  Without `return`, the very first node pointed to *itself* (`ln.Next = &ln`). The original test only checked `ll.Head.Datum` after one insert, so it passed -- while a second `Add` or `Print` looped forever and overflowed the stack.
- **`Remove` nil-pointer panic on head or missing values:** The original `Remove` always skipped `l.Head` and dereferenced `n.Next` without checking whether `iterateToValue` returned `nil`.
- **Pointer to a function (`*func(...)`):** In Go, function values are already reference-like and can be `nil`, so you almost never need a pointer to a function.

## Run and test

```bash
go test -v ./exercises/05-linked-list
go run ./exercises/05-linked-list
```

## Stretch exercises

1. Add a `Tail *LinkedListNode` field so `Add` runs in `O(1)` time (be careful to update `Tail` when `Remove` deletes the last node).
2. Convert `LinkedList` to use Go generics: `type LinkedList[T comparable] struct`. (Why does `Remove` require `comparable` instead of `any`?)
