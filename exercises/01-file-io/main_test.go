package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestAppendLine(t *testing.T) {
	seed, err := os.ReadFile("testdata/input.txt")
	if err != nil {
		t.Fatalf("read fixture: %v", err)
	}

	// Copy the fixture into t.TempDir so running tests never dirties git.
	target := filepath.Join(t.TempDir(), "input.txt")
	if err := os.WriteFile(target, seed, 0o644); err != nil {
		t.Fatalf("seed temp file: %v", err)
	}

	if err := appendLine(target, "test line!!"); err != nil {
		t.Fatalf("appendLine returned error: %v", err)
	}

	got, err := os.ReadFile(target)
	if err != nil {
		t.Fatalf("read updated file: %v", err)
	}
	want := "hello world!\ntest line!!\n"
	if string(got) != want {
		t.Errorf("got %q, want %q", string(got), want)
	}
}

func TestAppendLineMissingFile(t *testing.T) {
	missing := filepath.Join(t.TempDir(), "does-not-exist.txt")
	if err := appendLine(missing, "hello"); err == nil {
		t.Error("expected an error when reading a missing file")
	}
}
