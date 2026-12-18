---
id: 02-json-files
number: 2
title: Reading and Updating JSON Files
subtitle: Decoding with encoding/json, maps versus structs, MarshalIndent, and safe write modes
group: Foundations
exercise: exercises/02-json-files
run: go run ./exercises/02-json-files -file /tmp/sample.json -key test -value hello
test: go test -v ./exercises/02-json-files
estimated_minutes: 10
tags: [json, encoding, file-io, kata]
optional: false
---

## Goal

Load a JSON object from disk, insert or overwrite a top-level string key without losing unrelated keys, and write the formatted JSON back (originally Kata 2).

## Core concepts

- **`json.Unmarshal` vs. `json.NewDecoder`:** When you already hold the full file in a `[]byte` from `os.ReadFile`, `json.Unmarshal` is shorter and rejects trailing garbage after the first JSON value. Save `json.NewDecoder` for streaming `io.Reader` inputs like HTTP request bodies or newline-delimited JSON.
- **`map[string]any` vs. structs:** For fixed schemas, prefer a Go `struct` with `json:"..."` tags so the compiler catches typos. When you need to preserve *unknown* keys while editing one field, `map[string]any` (`any` is Go's alias for `interface{}`) keeps every other field intact.
- **Formatting with `json.MarshalIndent`:** Human-edited files stay much easier to diff in git when written with consistent indentation and a trailing newline (`'\n'`).
- **Guarding against `null`:** If the file contains the literal `null`, `json.Unmarshal` leaves a `map[string]any` set to `nil`. Writing to a `nil` map panics at runtime, so initialize it with `make` first.

## Code walkthrough

```go
var data map[string]any
if err := json.Unmarshal(raw, &data); err != nil {
	return fmt.Errorf("decode %s: %w", filename, err)
}
if data == nil {
	data = make(map[string]any)
}

data[key] = value
encoded, err := json.MarshalIndent(data, "", "  ")
if err != nil {
	return fmt.Errorf("encode %s: %w", filename, err)
}
encoded = append(encoded, '\n')
return os.WriteFile(filename, encoded, 0o644)
```

Notice that `encoding/json` sorts map keys alphabetically when marshaling, so outputs are deterministic in tests and diffs.

## What broke first (common pitfalls)

- **Passing `fs.ModeExclusive` to `os.WriteFile`:** Just like Kata 1, the original Kata 2 passed a `fs.FileMode` type bit (`fs.ModeExclusive`) instead of `0o644`. If you truly need to fail when a file already exists, pass `os.O_CREATE|os.O_EXCL|os.O_WRONLY` to `os.OpenFile`.
- **Numbers decode as `float64` in `map[string]any`:** When unmarshaling into `any`, JSON numbers become `float64`. That can lose precision on 64-bit integers unless you call `decoder.UseNumber()`.
- **Mutating `testdata/` in tests:** `TestUpdateJSONKey` now copies `testdata/sample.json` into `t.TempDir()` instead of stamping `time.Now()` into the tracked fixture.

## Run and test

```bash
go test -v ./exercises/02-json-files
printf '{"foo":"bar"}\n' > /tmp/sample.json
go run ./exercises/02-json-files -file /tmp/sample.json -key updated -value "today"
```

## Stretch exercises

1. Add a test where the input file contains `null` and confirm `updateJSONKey` returns `{"k": "v"}` instead of panicking.
2. Add a `-delete` flag that removes a key using Go's built-in `delete(data, key)`.
3. Switch to `json.NewDecoder` with `UseNumber()` and preserve a 64-bit integer field like `9007199254740993` without rounding.
