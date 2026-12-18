---
id: 01-file-io
number: 1
title: Reading and Writing Text Files
subtitle: Reading a file with os.ReadFile, appending cleanly, Unix permission modes, and isolated tests with t.TempDir()
group: Foundations
exercise: exercises/01-file-io
run: go run ./exercises/01-file-io -file /tmp/demo.txt -line "hello"
test: go test -v ./exercises/01-file-io
estimated_minutes: 10
tags: [os, file-io, testing, kata]
optional: false
---

## Goal

Read an existing text file into memory, append a new line of text, and write the result back to disk (originally Kata 1).

## Core concepts

- **`os.ReadFile` and `os.WriteFile`:** For small files, these two helpers replace the older `io/ioutil` functions deprecated in Go 1.16. They handle opening and closing the file descriptor for you.
- **Wrapping errors with `%w`:** Returning `fmt.Errorf("read %s: %w", filename, err)` adds the failing path without hiding the underlying error from `errors.Is` (such as `os.ErrNotExist`).
- **Octal file permissions (`0o644`):** The third argument to `os.WriteFile` specifies the permission bits used when creating a *new* file (`0o644` means owner read/write, group and others read-only).
- **Isolated tests with `t.TempDir()`:** Copy any checked-in `testdata/` fixture into a temporary directory before modifying it. Go cleans up `t.TempDir()` automatically when the test finishes.

## Code walkthrough

`appendLine` reads the file, strips at most one trailing newline so it does not insert blank lines, and writes the updated text back:

```go
func appendLine(filename, line string) error {
	existing, err := os.ReadFile(filename)
	if err != nil {
		return fmt.Errorf("read %s: %w", filename, err)
	}

	trimmed := strings.TrimSuffix(string(existing), "\n")
	var updated string
	if trimmed == "" {
		updated = line + "\n"
	} else {
		updated = trimmed + "\n" + line + "\n"
	}

	if err := os.WriteFile(filename, []byte(updated), 0o644); err != nil {
		return fmt.Errorf("write %s: %w", filename, err)
	}
	return nil
}
```

In `main_test.go`, `TestAppendLine` reads `testdata/input.txt`, copies it into `t.TempDir()`, calls `appendLine`, and asserts the exact resulting bytes.

## What broke first (common pitfalls)

- **Passing `fs.ModeAppend` as a file mode:** The original Kata 1 passed `fs.ModeAppend` to `os.WriteFile`. `fs.ModeAppend` is a *mode bit* (for `fs.FileInfo.Mode()`), not a permission mask -- on a newly created file it sets permission bits to `0000`, making the file unreadable. To actually append without rewriting the whole file, use `os.OpenFile(filename, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0o644)`.
- **Ignoring the `os.WriteFile` error:** The first version discarded the returned error, which hides full-disk or read-only-file failures.
- **Mutating tracked fixtures in place:** Running the original `go test` appended `"test line!!"` straight into the checked-in `testdata/input.txt` every single time, dirtying `git status`. Always copy writable fixtures into `t.TempDir()`.

## Run and test

```bash
go test -v ./exercises/01-file-io
printf "hello world!\n" > /tmp/demo.txt
go run ./exercises/01-file-io -file /tmp/demo.txt -line "second line"
```

## Stretch exercises

1. Rewrite `appendLine` using `os.OpenFile` with `os.O_APPEND|os.O_WRONLY` so it works on multi-gigabyte logs without reading the whole file into memory.
2. Add a `-create` flag that creates the file if it does not exist, and verify the behavior using `errors.Is(err, os.ErrNotExist)` when `-create` is false.
