package bst

import (
	"slices"
	"testing"
)

func TestBSTInsertContainsDelete(t *testing.T) {
	t.Skip("TODO: implement exercises/14-binary-search-tree/bst.go, then remove this skip")

	var tree Tree[int]
	for _, v := range []int{20, 10, 30, 5, 15, 25, 35, 15} {
		tree.Insert(v)
	}
	if !tree.Contains(15) || tree.Contains(99) {
		t.Fatalf("unexpected Contains results")
	}
	if got, want := tree.InOrder(), []int{5, 10, 15, 20, 25, 30, 35}; !slices.Equal(got, want) {
		t.Fatalf("InOrder() = %v, want %v", got, want)
	}

	// Leaf, one-child, missing, and two-child root deletions.
	if !tree.Delete(5) || tree.Delete(999) {
		t.Errorf("unexpected Delete result for leaf/missing")
	}
	if !tree.Delete(20) {
		t.Errorf("expected Delete(20) on two-child root to return true")
	}
	if got, want := tree.InOrder(), []int{10, 15, 25, 30, 35}; !slices.Equal(got, want) {
		t.Errorf("InOrder() after deletes = %v, want %v", got, want)
	}
}
