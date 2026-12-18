---
id: 06-advent-of-code
number: 6
title: Advent of Code Input Parsing
subtitle: Parsing blank-line groups with strings.Split and strconv.Atoi, plus lookup maps for scoring
group: Algorithms & Text
exercise: exercises/06-advent-of-code
run: go test -v ./exercises/06-advent-of-code
test: go test -v ./exercises/06-advent-of-code
estimated_minutes: 10
tags: [strings, maps, strconv, advent-of-code]
optional: false
---

## Goal

Solve two Advent of Code 2022 puzzles (Day 1 Part 1: Calorie Counting; Day 2 Part 1: Rock Paper Scissors) using Go's `strings`, `strconv`, and `map` types.

## Core concepts

- **Splitting structured text:** Day 1 separates elves with blank lines (`"\n\n"`) and individual snacks with single newlines (`"\n"`). Calling `strings.TrimSpace` on the file and each line handles trailing newlines and Windows `\r\n` endings cleanly.
- **Explicit conversion errors:** `strconv.Atoi` returns an error on non-integer text. Propagating that error (instead of silently continuing) catches malformed input right away.
- **Lookup tables over nested `if`/`switch`:** Day 2 only has `3 x 3 = 9` possible rounds. Storing the precomputed scores in a package-level `map[string]int` keeps the scoring loop to a few lines and makes every outcome easy to audit.
- **Go's `testdata/` convention:** The `go` tool automatically ignores any directory named `testdata`, and runs tests with the package directory as the working directory -- so `"testdata/day1.txt"` works reliably whether you run `go test ./...` from the repo root or inside the package.

## Code walkthrough

In Day 2, lifting `rpsScores` to package scope avoids rebuilding the map on every call, and missing keys cleanly evaluate to `0` (Go's zero value for `int`):

```go
var rpsScores = map[string]int{
	"A X": 3 + 1, "A Y": 6 + 2, "A Z": 0 + 3,
	"B X": 0 + 1, "B Y": 3 + 2, "B Z": 6 + 3,
	"C X": 6 + 1, "C Y": 0 + 2, "C Z": 3 + 3,
}

func doDay2(resourceFile string) (int, error) {
	in, err := os.ReadFile(resourceFile)
	if err != nil {
		return -1, fmt.Errorf("read %s: %w", resourceFile, err)
	}

	total := 0
	for _, line := range strings.Split(string(in), "\n") {
		round := strings.TrimSpace(line)
		if round == "" {
			continue
		}
		total += rpsScores[round]
	}
	return total, nil
}
```

## What broke first (common pitfalls)

- **Ignored function parameter in `doDay2`:** The original `doDay2(resourceFile string)` accepted a filename parameter and then hardcoded `ioutil.ReadFile("resources/day2.txt")` inside the body. Because the only test happened to pass `"resources/day2.txt"`, it went unnoticed! `TestDoDay2UsesProvidedPath` now guards against that regression using a tiny file in `t.TempDir()`.
- **Deprecated `io/ioutil.ReadFile`:** Replaced with `os.ReadFile`.
- **Silent error swallowing in `doDay1`:** Skipping `strconv.Atoi` errors was only needed to ignore trailing blank lines; trimming whitespace first lets us skip empty lines explicitly and return an error on bad tokens.
- **Using `t.Errorf` instead of `t.Fatalf` after an unexpected error:** When setup or the call under test returns an error, `t.Fatalf` stops that test cleanly instead of piling on a bogus secondary failure.

## Run and test

```bash
go test -v ./exercises/06-advent-of-code
```

## Stretch exercises

1. Add `doDay1Part2` to return the sum of the top three elves' calories (using `slices.Sort` from the Go 1.21+ standard library).
2. Add `doDay2Part2`, where `X`/`Y`/`Z` mean lose, draw, and win instead of rock, paper, and scissors.

## References

- [Advent of Code 2022](https://adventofcode.com/2022)
