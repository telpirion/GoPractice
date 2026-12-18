---
id: 07-number-to-words
number: 7
title: Converting Integers to English Words
subtitle: Digit decomposition, fixed lookup arrays, boundary checks, and table-driven stdlib tests
group: Algorithms & Text
exercise: exercises/07-number-to-words
run: go test -v ./exercises/07-number-to-words
test: go test -v ./exercises/07-number-to-words
estimated_minutes: 10
tags: [strings, slices, tdd, testing]
optional: false
---

## Goal

Convert an unsigned integer in `[0, 9999]` into its English wording (for example, `7068` becomes `"seven-thousand, sixty-eight"`) and verify the rules with table-driven tests (originally `nlp-converter`).

## Core concepts

- **Digit decomposition with `/` and `%`:** Integer division and modulo split a base-10 number cleanly into `thousands := number / 1000`, `hundreds := (number % 1000) / 100`, and `remainder := number % 100`.
- **Fixed arrays vs. maps for dense indices:** When keys are contiguous integers starting at `0`, a package-level array (`[...]string{"zero", "one", ...}`) is faster than a `map[uint]string` and avoids allocating a fresh map on every function call.
- **Building strings with `[]string` + `strings.Join`:** Collecting only the non-empty segments (`hundreds`, `tens/teens/ones`) and joining them with `" "` avoids awkward post-processing like `strings.Replace(..., "  ", " ", -1)` and `strings.TrimRight`.
- **Explicit boundary errors:** Checking `if number >= 10000` at the top of the function makes the supported domain explicit instead of silently truncating higher digits.
- **Stdlib tests vs. `testify`:** The original test file imported `github.com/stretchr/testify/assert` solely for `assert.Equal`. Dropping it for a plain `if got != tc.want { t.Errorf(...) }` keeps `GoPractice` at zero external dependencies (which is also standard Go idiom for small packages).

## Code walkthrough

Handling `10..19` (teens) separately from `20..99` inside a tagless `switch` keeps the branching shallow:

```go
var lowParts []string
if hundreds > 0 {
	lowParts = append(lowParts, onesWords[hundreds]+"-hundred")
}

switch {
case remainder >= 20:
	tens := remainder / 10
	ones := remainder % 10
	if ones == 0 {
		lowParts = append(lowParts, tensWords[tens])
	} else {
		lowParts = append(lowParts, tensWords[tens]+"-"+onesWords[ones])
	}
case remainder >= 10:
	lowParts = append(lowParts, teenWords[remainder-10])
case remainder > 0:
	lowParts = append(lowParts, onesWords[remainder])
}
```

At the end, if `thousands > 0`, we only append `", " + low` when `low != ""`, so `1000` produces `"one-thousand"` instead of `"one-thousand, "`.

## What broke first (common pitfalls)

- **Trailing comma on exact thousands (`1000`, `2000`):** The original `fmt.Sprintf("%s, %s %s%s", ...)` always emitted `", "` even when `hundreds`, `tens`, and `ones` were all zero.
- **Silent truncation for `>= 10000`:** Dividing `12345 / 1000` yielded `12`, which missed the `thousandsMap` lookup (`1..9`) and returned `", three-hundred forty-five"` with a `nil` error. Always validate inputs at the boundary.
- **Reallocating four lookup maps per call:** Moving constant lookup tables to package scope keeps the function shorter and allocation-free on lookups.

## Run and test

```bash
go test -v ./exercises/07-number-to-words
```

## Stretch exercises

1. Extend `IntegerToWordedString` to handle up to `999_999` by factoring out a helper `underThousand(n uint) string` and reusing it for both the thousands and ones groups.
2. Add a `ConvertSigned(n int)` wrapper that prepends `"negative "` for negative numbers (watch out for `math.MinInt`!).
