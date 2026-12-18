package main

import (
	"sync"
	"testing"
)

func TestQueueRunsAllCallbacks(t *testing.T) {
	q := Queue{
		work: func() int { return 42 },
	}

	var mu sync.Mutex
	seen := make(map[string]int)

	items := []string{"one", "two", "three", "four", "five"}
	for _, item := range items {
		q.Do(item, func(s QueueStatus) {
			mu.Lock()
			defer mu.Unlock()
			seen[s.Datum.(string)] = s.Status
		})
	}
	q.Close()

	if len(seen) != len(items) {
		t.Fatalf("got %d callbacks, want %d (%v)", len(seen), len(items), seen)
	}
	for _, item := range items {
		if seen[item] != 42 {
			t.Errorf("seen[%q] = %d, want 42", item, seen[item])
		}
	}
}
