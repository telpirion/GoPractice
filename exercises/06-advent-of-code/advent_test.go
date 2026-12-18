package advent

import (
	"os"
	"path/filepath"
	"testing"
)

func TestDay1(t *testing.T) {
	got, _, err := doDay1("testdata/day1.txt")
	if err != nil {
		t.Fatalf("doDay1 returned error: %v", err)
	}
	if want := 66306; got != want {
		t.Errorf("got %d, want %d", got, want)
	}
}

func TestDay2(t *testing.T) {
	got, err := doDay2("testdata/day2.txt")
	if err != nil {
		t.Fatalf("doDay2 returned error: %v", err)
	}
	if want := 13565; got != want {
		t.Errorf("got %d, want %d", got, want)
	}
}

func TestDoDay2UsesProvidedPath(t *testing.T) {
	// Ensures doDay2 honors its resourceFile argument instead of reading a hardcoded file.
	sample := filepath.Join(t.TempDir(), "mini.txt")
	if err := os.WriteFile(sample, []byte("A Y\nB X\nC Z\n"), 0o644); err != nil {
		t.Fatalf("write fixture: %v", err)
	}
	got, err := doDay2(sample)
	if err != nil {
		t.Fatalf("doDay2 returned error: %v", err)
	}
	if want := 8 + 1 + 6; got != want {
		t.Errorf("got %d, want %d", got, want)
	}
}
