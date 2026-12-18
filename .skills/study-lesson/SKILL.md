---
name: study-lesson
description: >-
  Add or update a Go coding exercise, its paired Markdown lesson, its
  quiz-bank JSON file, and the generated Canvas-style study guide outputs in
  GoPractice.
---

# Add or Update a GoPractice Lesson

Follow `AGENTS.md` before making changes.

## Step 1. Create or update the exercise

1. Pick the next zero-padded identifier `<NN>-<slug>` (for example, `12-binary-search-tree`).
2. Add the exercise package under `exercises/<NN>-<slug>/` using the Go standard library only (no nested `go.mod`).
3. Put read-only fixtures in `exercises/<NN>-<slug>/testdata/` and copy writable fixtures into `t.TempDir()` inside tests.
4. Confirm the package passes `gofmt`, `go vet`, `go test -count=1 -race`, and `go build`.

## Step 2. Write the Markdown lesson

1. Create `lessons/<NN>-<slug>.md` with YAML frontmatter:
   - `id`, `number`, `title`, `subtitle`, `group`, `exercise`, `run`, `test`, `estimated_minutes`, `tags`, `optional`.
   - Use an existing group from `lessons/course.json` (`Foundations`, `Algorithms & Text`, `Concurrency & CLI`, or `Isolated Module`) unless adding a new group intentionally.
2. Include these sections:
   - `## Goal`
   - `## Core concepts`
   - `## Code walkthrough` (with short, verified snippets from the actual exercise)
   - `## What broke first (common pitfalls)` (real bugs or Go gotchas)
   - `## Run and test`
   - `## Stretch exercises`
3. Use plain Markdown (no raw HTML). Keep the voice clear, direct, and free of Unicode em-dashes (`--` is preferred).
4. Add any reusable one-liner or gotcha to `lessons/cheat-sheet.md` when it applies across lessons.

## Step 3. Add quiz questions

1. Create `docs/data/questions_<NN>-<slug>.json` containing 4 to 6 questions mixing `multiple_choice`, `code_reading`, `true_false`, and `multiple_answers`.
2. Give every question a unique `id` (for example, `go12-01`), `topic`, `type`, `points`, `prompt`, `code` (or `null`), `lang` (or `null`), `options` (each with `id`, `text`, `rationale`), `correct_option_id` (or `correct_option_ids` for `multiple_answers`), `solution`, and `lesson_id`.
3. Use backticks, `**bold**`, and `*italic*` only inside text fields -- no raw HTML tags.

## Step 4. Rebuild and verify

1. Update the lesson table in `README.md`.
2. Run `make all` (`guide`, `vet`, `test`, `build`) and `node --check docs/app.js` if you edited frontend JS.
3. Confirm `git status` shows no stray binaries or modified `testdata/` files.
