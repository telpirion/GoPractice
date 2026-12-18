// Package bst is a TODO exercise stub for Lesson 14 (CURRICULUM ID: C06).
package bst

import "cmp"

// Tree is a generic binary search tree storing unique ordered values.
type Tree[T cmp.Ordered] struct {
	// TODO: Add Root *Node[T] (and optionally size int).
}

// Insert adds v to the tree, ignoring duplicates.
func (t *Tree[T]) Insert(v T) {
	// TODO: Insert v maintaining the BST invariant (left < node < right).
}

// Contains reports whether v is present in the tree.
func (t *Tree[T]) Contains(v T) bool {
	// TODO: Search for v.
	return false
}

// Delete removes v from the tree, reporting whether it was found and removed.
func (t *Tree[T]) Delete(v T) bool {
	// TODO: Handle leaf, one-child, and two-child (in-order successor or
	// predecessor) removal, including deleting the root node.
	return false
}

// InOrder returns all values in ascending sorted order.
func (t *Tree[T]) InOrder() []T {
	// TODO: Traverse left, node, right.
	return nil
}
