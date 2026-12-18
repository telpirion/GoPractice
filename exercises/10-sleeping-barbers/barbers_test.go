package sleepingbarbers

import (
	"testing"
	"time"
)

func TestRunSimulation(t *testing.T) {
	served, dropped, err := runSimulation(3, 3, 12, 2*time.Millisecond)
	if err != nil {
		t.Fatalf("runSimulation error: %v", err)
	}
	if served+dropped != 12 {
		t.Errorf("served (%d) + dropped (%d) = %d, want 12", served, dropped, served+dropped)
	}
	if served == 0 {
		t.Error("expected at least one customer to be served")
	}
}

func TestRunSimulationZeroWaitingChairs(t *testing.T) {
	served, dropped, err := runSimulation(1, 0, 8, 5*time.Millisecond)
	if err != nil {
		t.Fatalf("runSimulation error: %v", err)
	}
	if served+dropped != 8 {
		t.Errorf("served (%d) + dropped (%d) = %d, want 8", served, dropped, served+dropped)
	}
}

func TestRunSimulationInvalidArgs(t *testing.T) {
	if _, _, err := runSimulation(0, 2, 5, time.Millisecond); err == nil {
		t.Error("expected error when numBarbers is 0")
	}
}
