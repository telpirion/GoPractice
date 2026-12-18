# Repository Instructions (`GoPractice`)

## General structure

- Keep all core exercises inside `exercises/<NN>-<slug>/` under the single root `go.mod` (`github.com/telpirion/GoPractice`).
- Keep the root `go.mod` **standard-library only** (zero third-party dependencies). Use `testing` assertions directly rather than adding `testify`.
- Keep `prodneutral/` isolated with its own `go.mod` and `go.sum`. Do not commit `go.work` or `go.work.sum` (both are gitignored so `go test ./...` stays fast and offline).
- Never commit compiled binaries or local `.DS_Store` files.

## Coding and testing conventions

- Every exercise must have at least one `_test.go` file and pass `go test -count=1 -race ./...` and `go vet ./...`.
- Copy any writable fixture from `testdata/` into `t.TempDir()` so running tests never dirties `git status`.
- Use `t.Fatalf` when a prerequisite or unexpected error stops the test from making meaningful progress; use `t.Errorf` for independent checks in table-driven loops.
- Bind local HTTP practice servers to `127.0.0.1` (never `0.0.0.0`) and configure `ReadHeaderTimeout` on an explicit `http.Server`.
- Never hardcode local home paths, project IDs, or service-account JSON paths in source or tests.

## Lessons and Canvas study guide

- Every exercise gets one Markdown lesson at `lessons/<NN>-<slug>.md` with matching YAML frontmatter (`id`, `number`, `title`, `subtitle`, `group`, `exercise`, `run`, `test`, `estimated_minutes`, `tags`, `optional`).
- After editing any file in `lessons/` or `docs/data/questions_*.json`, always run `make guide` (`python3 scripts/build-guide.py`) so `docs/lessons/*.json` and `docs/data/manifest.json` stay in sync.
- Keep `docs/index.html`, `docs/styles.css`, and `docs/app.js` generic (driven by `lessons/course.json` and `docs/data/manifest.json`) so the shell can be reused across other `*Practice` repositories.
- Do not add `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, inline `<script>`, inline `style="..."`, or external CDN scripts to `docs/`.
- Whenever adding or renaming an exercise, update the lesson table in `README.md`.
