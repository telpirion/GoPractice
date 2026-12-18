package queue

import "testing"

func TestQueueLifecycle(t *testing.T) {
	t.Skip("TODO: implement exercises/13-queue/queue.go, then remove this skip")

	var q Queue[string]
	if !q.IsEmpty() || q.Len() != 0 {
		t.Fatalf("new queue should be empty, got len=%d", q.Len())
	}
	if _, ok := q.Dequeue(); ok {
		t.Fatal("Dequeue on empty queue should return ok=false")
	}

	q.Enqueue("first")
	q.Enqueue("second")
	q.Enqueue("third")
	if got, ok := q.Peek(); !ok || got != "first" {
		t.Errorf("Peek() = (%q, %v), want (first, true)", got, ok)
	}

	for _, want := range []string{"first", "second", "third"} {
		got, ok := q.Dequeue()
		if !ok || got != want {
			t.Errorf("Dequeue() = (%q, %v), want (%q, true)", got, ok, want)
		}
	}
	if !q.IsEmpty() || q.Len() != 0 {
		t.Errorf("expected empty queue, got len=%d", q.Len())
	}
}
