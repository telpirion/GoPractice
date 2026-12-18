---
id: 09-file-search
number: 9
title: Concurrent CLI File Search
subtitle: Walking directories with filepath.WalkDir, compiling escaped regexes once, and bounded goroutine pools
group: Concurrency & CLI
exercise: exercises/09-file-search
run: go run ./exercises/09-file-search --repo ./exercises --search "WaitGroup,httptest"
test: go test -race -v ./exercises/09-file-search
estimated_minutes: 15
tags: [cli, flag, regexp, concurrency, filepath]
optional: false
---

## Goal

Search a directory tree for one or more comma-separated terms across allow-listed source file types (including `Dockerfile`), matching terms even when split across hyphens, underscores, or multi-line comments (originally `file-search`).

## Core concepts

- **`filepath.WalkDir` over `os.ReadDir` recursion:** `WalkDir` walks trees efficiently without calling `os.Lstat` on every entry, handles OS path separators via `filepath`, and lets you skip entire subtrees like `.git` by returning `filepath.SkipDir`.
- **Compile regexes once and escape literal input:** Compiling a `*regexp.Regexp` inside a per-file loop wastes CPU. Wrapping each whitespace-separated word with `regexp.QuoteMeta` lets you search for literal strings like `foo.bar (v1)` without parentheses or dots turning into regex syntax (or panicking on `regexp.MustCompile`).
- **Bounded concurrency with a semaphore channel:** Sending an empty struct into `sem := make(chan struct{}, runtime.NumCPU())` before starting a scan caps how many files are open in memory at once, preventing `too many open files` errors on large repositories.
- **Deterministic output order:** Goroutines finish in arbitrary order. Sorting the collected `[]Match` slice by `(Term, Path)` makes both CLI output and unit tests reproducible.
- **Avoid mutating process-global state:** Keep `flag` parsing inside `main()` and pass paths explicitly into `searchRepo(repoDir, rawTerms)` so the core logic is easy to unit-test in parallel.

## Code walkthrough

Each comma-separated search term is split on whitespace, escaped, and joined with `spacePattern` so `"Vertex AI"` also matches `Vertex-AI`, `Vertex_AI`, or `// Vertex\n// AI`:

```go
const spacePattern = `([-_]|\s*\n\s*(#|//)\s*|\s*",[\s\n]*"\s*|\s*)`

tokens := strings.Fields(term)
escaped := make([]string, len(tokens))
for i, tok := range tokens {
	escaped[i] = regexp.QuoteMeta(tok)
}
re, err := regexp.Compile(strings.Join(escaped, spacePattern))
```

Inside `searchRepo`, each worker reads one file, checks all compiled terms in a single pass, appends hits under `mu.Lock()`, and converts paths to forward slashes with `filepath.ToSlash` for consistent output across macOS, Linux, and Windows.

## What broke first (common pitfalls)

- **Calling `os.Chdir(*repoPath)` inside `doSearch`:** Changing the process working directory broke relative `--repo` paths on the second comma-separated term and leaked state into other tests in the same process. Walking `repoDir` directly avoids `os.Chdir` completely.
- **Missing extensionless `Dockerfile`:** The original `strings.Split(path, ".")` skipped any filename without a dot, so `"Dockerfile"` in `EXTENSIONS_TO_READ` could never match! Checking `filepath.Base(path) == "Dockerfile"` fixes it.
- **Not skipping `.git/`:** Scanning `.git/` wastes time and hits internal git files.
- **Re-opening the output file on every match without returning on error:** The original `printResult` logged an `os.OpenFile` error and then still called `defer f.Close()` on a `nil` `*os.File`. Collecting sorted matches and calling `writeMatches` once is faster and safer.
- **Using `defer recover()` instead of returning errors:** Using `regexp.QuoteMeta` and `regexp.Compile` handles bad input with normal Go errors rather than catching panics.

## Run and test

```bash
go test -race -v ./exercises/09-file-search

# Search this repository for two terms:
go run ./exercises/09-file-search \
  --repo ./exercises \
  --search "WaitGroup,httptest" \
  --output /tmp/search-results.txt
```

## Stretch exercises

1. Add a `--ignore-case` flag that prepends `(?i)` to each compiled regex.
2. Replace `os.ReadFile` with `bufio.Scanner` (or skip files larger than a configurable `--max-bytes` flag) so multi-hundred-megabyte JSON dumps do not spike RAM.
