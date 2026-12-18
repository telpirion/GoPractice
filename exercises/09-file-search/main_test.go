package main

import (
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

func TestSearchRepo(t *testing.T) {
	root := t.TempDir()
	files := map[string]string{
		"notes.md":        "Check out Vertex-AI and foo.bar (v1).\n",
		"sub/code.go":     "// Vertex\n// AI comment\npackage sub\n",
		"Dockerfile":      "FROM golang:1.22\n# Vertex AI\n",
		"ignored.bin":     "Vertex AI inside binary extension\n",
		".git/config":     "Vertex AI inside git metadata\n",
		"no-match.txt":    "nothing to see here\n",
		"foo_bar_literal": "no extension\n",
	}
	for rel, content := range files {
		full := filepath.Join(root, rel)
		if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
			t.Fatalf("mkdir %s: %v", rel, err)
		}
		if err := os.WriteFile(full, []byte(content), 0o644); err != nil {
			t.Fatalf("write %s: %v", rel, err)
		}
	}

	cwd, err := os.Getwd()
	if err != nil {
		t.Fatalf("getwd: %v", err)
	}

	got, err := searchRepo(root, "Vertex AI, foo.bar (v1)")
	if err != nil {
		t.Fatalf("searchRepo error: %v", err)
	}

	// Verify searchRepo did not alter the process working directory.
	afterCwd, _ := os.Getwd()
	if afterCwd != cwd {
		t.Errorf("working directory changed from %q to %q", cwd, afterCwd)
	}

	want := []Match{
		{Term: "Vertex AI", Path: "Dockerfile"},
		{Term: "Vertex AI", Path: "notes.md"},
		{Term: "Vertex AI", Path: "sub/code.go"},
		{Term: "foo.bar (v1)", Path: "notes.md"},
	}
	if !reflect.DeepEqual(got, want) {
		t.Errorf("got %+v, want %+v", got, want)
	}

	outFile := filepath.Join(t.TempDir(), "results.txt")
	if err := writeMatches(outFile, got); err != nil {
		t.Fatalf("writeMatches error: %v", err)
	}
	raw, err := os.ReadFile(outFile)
	if err != nil {
		t.Fatalf("read output: %v", err)
	}
	if !strings.Contains(string(raw), "!,Vertex AI,Dockerfile\n") {
		t.Errorf("unexpected output file contents: %q", string(raw))
	}
}
