// Package stack is a TODO exercise stub for Lesson 12 (CURRICULUM ID: C03).
package stack

// Stack is a generic LIFO (last-in, first-out) stack.
type Stack[T any] struct {
	// TODO: Add backing storage (for example, a slice []T).
}

// Push adds v to the top of the stack.
func (s *Stack[T]) Push(v T) {
	// TODO: Append v to the top of the stack.
}

// Pop removes and returns the top element, or (zero, false) if empty.
func (s *Stack[T]) Pop() (T, bool) {
	var zero T
	// TODO: Pop the top element, clear its slot to avoid retaining references,
	// and return (val, true). Return (zero, false) when empty.
	return zero, false
}

// Peek returns the top element without removing it, or (zero, false) if empty.
func (s *Stack[T]) Peek() (T, bool) {
	var zero T
	// TODO: Return the top element without modifying the stack.
	return zero, false
}

// Len reports the number of elements currently in the stack.
func (s *Stack[T]) Len() int {
	// TODO: Return the current stack size.
	return 0
}

// IsEmpty reports whether the stack has zero elements.
func (s *Stack[T]) IsEmpty() bool {
	// TODO: Return true when Len() == 0.
	return true
}
