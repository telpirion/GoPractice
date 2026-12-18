package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestUpdateJSONKey(t *testing.T) {
	seed, err := os.ReadFile("testdata/sample.json")
	if err != nil {
		t.Fatalf("read fixture: %v", err)
	}

	target := filepath.Join(t.TempDir(), "sample.json")
	if err := os.WriteFile(target, seed, 0o644); err != nil {
		t.Fatalf("seed temp file: %v", err)
	}

	if err := updateJSONKey(target, "test", "Oct 20 11:01:06"); err != nil {
		t.Fatalf("updateJSONKey returned error: %v", err)
	}

	raw, err := os.ReadFile(target)
	if err != nil {
		t.Fatalf("read updated file: %v", err)
	}

	var got map[string]string
	if err := json.Unmarshal(raw, &got); err != nil {
		t.Fatalf("decode updated file: %v", err)
	}
	if got["foo"] != "bar" {
		t.Errorf("existing key foo = %q, want %q", got["foo"], "bar")
	}
	if got["test"] != "Oct 20 11:01:06" {
		t.Errorf("updated key test = %q, want %q", got["test"], "Oct 20 11:01:06")
	}
}

func TestUpdateJSONKeyInvalidJSON(t *testing.T) {
	target := filepath.Join(t.TempDir(), "broken.json")
	if err := os.WriteFile(target, []byte("{not valid json"), 0o644); err != nil {
		t.Fatalf("seed broken file: %v", err)
	}
	if err := updateJSONKey(target, "k", "v"); err == nil {
		t.Error("expected an error for invalid JSON")
	}
}
