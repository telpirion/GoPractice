// Package queue is a TODO exercise stub for Lesson 13 (CURRICULUM ID: C04).
package queue

// Queue is a generic FIFO (first-in, first-out) queue.
type Queue[T any] struct {
	// TODO: Add backing storage (slice, two-stack queue, or ring buffer).
}

// Enqueue appends v to the back of the queue.
func (q *Queue[T]) Enqueue(v T) {
	// TODO: Insert v at the back of the queue.
}

// Dequeue removes and returns the front element, or (zero, false) if empty.
func (q *Queue[T]) Dequeue() (T, bool) {
	var zero T
	// TODO: Remove and return the front element, clearing the vacated slot to
	// avoid retaining references in the backing array.
	return zero, false
}

// Peek returns the front element without removing it, or (zero, false) if empty.
func (q *Queue[T]) Peek() (T, bool) {
	var zero T
	// TODO: Return the front element without modifying the queue.
	return zero, false
}

// Len reports the number of elements currently in the queue.
func (q *Queue[T]) Len() int {
	// TODO: Return the current queue size.
	return 0
}

// IsEmpty reports whether the queue has zero elements.
func (q *Queue[T]) IsEmpty() bool {
	// TODO: Return true when Len() == 0.
	return true
}
