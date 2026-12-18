package main

import (
	"reflect"
	"testing"
)

func TestLinkedListAddAndRemove(t *testing.T) {
	var ll LinkedList

	if got := ll.Remove(1); got != nil {
		t.Fatalf("remove on empty list = %v, want nil", got)
	}

	ll.Add(5)
	if ll.Head == nil || ll.Head.Next != nil {
		t.Fatalf("single-element list must terminate cleanly, got head=%+v", ll.Head)
	}

	ll.Add(10)
	ll.Add(15)
	if got, want := ll.Values(), []any{5, 10, 15}; !reflect.DeepEqual(got, want) {
		t.Fatalf("Values() = %v, want %v", got, want)
	}

	// Remove middle node.
	if removed := ll.Remove(10); removed == nil || removed.Datum != 10 {
		t.Fatalf("Remove(10) = %v, want node with Datum 10", removed)
	}
	// Remove missing node.
	if removed := ll.Remove(99); removed != nil {
		t.Errorf("Remove(99) = %v, want nil", removed)
	}
	// Remove head node.
	if removed := ll.Remove(5); removed == nil || removed.Datum != 5 {
		t.Fatalf("Remove(5) = %v, want node with Datum 5", removed)
	}
	// Remove remaining tail node.
	if removed := ll.Remove(15); removed == nil || removed.Datum != 15 {
		t.Fatalf("Remove(15) = %v, want node with Datum 15", removed)
	}
	if ll.Head != nil {
		t.Errorf("expected empty list after removing all nodes, got head=%+v", ll.Head)
	}
}
