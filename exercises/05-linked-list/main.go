package main

import "fmt"

func main() {
	var ll LinkedList
	ll.Add("alpha")
	ll.Add("beta")
	ll.Add("gamma")
	ll.Remove("beta")
	ll.Print()
}

// LinkedListNode holds a value and a pointer to the next node in the list.
type LinkedListNode struct {
	Datum any
	Next  *LinkedListNode
}

// LinkedList is a minimal singly linked list.
type LinkedList struct {
	Head *LinkedListNode
}

// Add appends a new node containing d to the end of the list.
func (l *LinkedList) Add(d any) {
	node := &LinkedListNode{Datum: d}
	if l.Head == nil {
		l.Head = node
		return
	}

	curr := l.Head
	for curr.Next != nil {
		curr = curr.Next
	}
	curr.Next = node
}

// Remove unlinks and returns the first node whose Datum equals val, or nil if
// no matching node is present.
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

// Values returns all node values in order from Head to tail.
func (l *LinkedList) Values() []any {
	var out []any
	for curr := l.Head; curr != nil; curr = curr.Next {
		out = append(out, curr.Datum)
	}
	return out
}

// Print writes each node value to stdout on its own line.
func (l *LinkedList) Print() {
	for _, v := range l.Values() {
		fmt.Println(v)
	}
}
