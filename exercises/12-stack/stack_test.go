package stack

import "testing"

func TestStackLifecycle(t *testing.T) {
	t.Skip("TODO: implement exercises/12-stack/stack.go, then remove this skip")

	var s Stack[int]
	if !s.IsEmpty() || s.Len() != 0 {
		t.Fatalf("new stack should be empty, got len=%d", s.Len())
	}
	if _, ok := s.Pop(); ok {
		t.Fatal("Pop on empty stack should return ok=false")
	}
	if _, ok := s.Peek(); ok {
		t.Fatal("Peek on empty stack should return ok=false")
	}

	s.Push(10)
	s.Push(20)
	s.Push(30)
	if s.Len() != 3 || s.IsEmpty() {
		t.Fatalf("expected len=3, got %d", s.Len())
	}
	if got, ok := s.Peek(); !ok || got != 30 {
		t.Errorf("Peek() = (%d, %v), want (30, true)", got, ok)
	}

	for _, want := range []int{30, 20, 10} {
		got, ok := s.Pop()
		if !ok || got != want {
			t.Errorf("Pop() = (%d, %v), want (%d, true)", got, ok, want)
		}
	}
	if !s.IsEmpty() {
		t.Errorf("expected empty stack after popping all items, got len=%d", s.Len())
	}
}
