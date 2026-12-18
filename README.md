# GoPractice

A structured collection of Go learning exercises, unit tests, Markdown lessons, and an interactive Canvas-style study guide. Every core exercise in `exercises/` uses only the Go standard library under a single root `go.mod`, so `make all` runs fast and offline.

> **Disclaimer:** These study materials were compiled with AI assistance and edited by me ([@telpirion](https://github.com/telpirion)). The Canvas-style study guide and quiz layout are adapted from my [`CumulativeStudyGuide`](https://github.com/telpirion/CumulativeStudyGuide) repository.

## Quick links

- **Interactive Canvas-Style Study Guide (GitHub Pages):** https://telpirion.github.io/GoPractice/ *(once GitHub Pages is set to `main` -> `/docs`)*
- **Quick Reference (Cheat Sheet):** [lessons/cheat-sheet.md](lessons/cheat-sheet.md)
- **Isolated GCP Client Module:** [prodneutral/README.md](prodneutral/README.md)
- **Standalone Fantasy Maps Prototype:** `FantasyWeb` was extracted into its own standalone repository to keep `GoPractice` focused on Go study exercises.

## Lessons and exercises

| # | Lesson | Exercise | Group | Quiz |
| :--- | :--- | :--- | :--- | :--- |
| 01 | [Reading and Writing Text Files](lessons/01-file-io.md) | [exercises/01-file-io](exercises/01-file-io) | Foundations | 5 Qs |
| 02 | [Reading and Updating JSON Files](lessons/02-json-files.md) | [exercises/02-json-files](exercises/02-json-files) | Foundations | 5 Qs |
| 03 | [Minimal HTTP Server and httptest](lessons/03-http-server.md) | [exercises/03-http-server](exercises/03-http-server) | Foundations | 5 Qs |
| 04 | [Ping-Ponging Messages with Channels](lessons/04-channels.md) | [exercises/04-channels](exercises/04-channels) | Concurrency & CLI | 5 Qs |
| 05 | [Building a Singly Linked List](lessons/05-linked-list.md) | [exercises/05-linked-list](exercises/05-linked-list) | Algorithms & Text | 5 Qs |
| 06 | [Advent of Code Input Parsing](lessons/06-advent-of-code.md) | [exercises/06-advent-of-code](exercises/06-advent-of-code) | Algorithms & Text | 5 Qs |
| 07 | [Converting Integers to English Words](lessons/07-number-to-words.md) | [exercises/07-number-to-words](exercises/07-number-to-words) | Algorithms & Text | 5 Qs |
| 08 | [Concurrent Callback Queue](lessons/08-callback-queue.md) | [exercises/08-callback-queue](exercises/08-callback-queue) | Concurrency & CLI | 5 Qs |
| 09 | [Concurrent CLI File Search](lessons/09-file-search.md) | [exercises/09-file-search](exercises/09-file-search) | Concurrency & CLI | 5 Qs |
| 10 | [The Sleeping Barbers Problem](lessons/10-sleeping-barbers.md) | [exercises/10-sleeping-barbers](exercises/10-sleeping-barbers) | Concurrency & CLI | 5 Qs |
| 11 | [GCP Client-Library Patterns (Optional)](lessons/11-gcp-client-patterns.md) | [prodneutral](prodneutral) | Isolated Module | 5 Qs |
| 12 | [Building a Generic Stack](lessons/12-stack.md) | [exercises/12-stack](exercises/12-stack) | Algorithms & Text | TODO stub |
| 13 | [Building a Generic Queue](lessons/13-queue.md) | [exercises/13-queue](exercises/13-queue) | Algorithms & Text | TODO stub |
| 14 | [Binary Search Tree (BST)](lessons/14-binary-search-tree.md) | [exercises/14-binary-search-tree](exercises/14-binary-search-tree) | Algorithms & Text | TODO stub |
| 15 | [Merge Sort](lessons/15-merge-sort.md) | [exercises/15-merge-sort](exercises/15-merge-sort) | Algorithms & Text | TODO stub |
| 16 | [Quicksort](lessons/16-quicksort.md) | [exercises/16-quicksort](exercises/16-quicksort) | Algorithms & Text | TODO stub |

## Repository layout

```text
GoPractice/
├── go.mod                     # Single stdlib-only root module (github.com/telpirion/GoPractice)
├── Makefile                   # One entry point to build, vet, test, and rebuild docs/
├── AGENTS.md                  # Repo conventions and workflow rules
├── .skills/study-lesson/      # Reusable skill for adding a new exercise, lesson, and quiz
├── exercises/                 # 10 isolated Go packages (01-file-io .. 10-sleeping-barbers)
├── lessons/                   # Authored Markdown lessons, cheat-sheet.md, and course.json
├── prodneutral/               # Isolated Go module with 8 Google Cloud Go SDK snippets
├── scripts/build-guide.py     # Stdlib Python script compiling lessons/ -> docs/ JSON AST
└── docs/                      # Reusable Canvas-style static web app + 55-question quiz bank
```

## Build, test, and preview locally

Requires Go `1.24.0+` (used automatically when `GOTOOLCHAIN` is enabled) and Python 3.

```bash
make all           # Rebuild docs/, run go vet, run go test -race, and build all exercises
make test          # Run go test -count=1 -race ./... (skips isolated prodneutral/)
make check-guide   # Verify generated JSON in docs/ matches lessons/
make serve-guide   # Preview the Canvas study guide at http://127.0.0.1:8000
```

To build or test the isolated Google Cloud snippets in `prodneutral/`, see [prodneutral/README.md](prodneutral/README.md):

```bash
make build-prodneutral
make test-prodneutral
```

## Ideas for future exercises (Tier 2 / 3)

- Min / max heap
- Tree comparison with goroutines
- Graphs and Dijkstra's algorithm
- Factory pattern

## License

MIT -- see [LICENSE](LICENSE).
