package advent

import (
	"fmt"
	"os"
	"strconv"
	"strings"
)

var rpsScores = map[string]int{
	"A X": 3 + 1,
	"A Y": 6 + 2,
	"A Z": 0 + 3,
	"B X": 0 + 1,
	"B Y": 3 + 2,
	"B Z": 6 + 3,
	"C X": 6 + 1,
	"C Y": 0 + 2,
	"C Z": 3 + 3,
}

// doDay1 solves Advent of Code 2022 Day 1 (Part 1), returning the highest
// calorie total and the zero-based elf index carrying it.
func doDay1(resourceFile string) (int, int, error) {
	in, err := os.ReadFile(resourceFile)
	if err != nil {
		return -1, -1, fmt.Errorf("read %s: %w", resourceFile, err)
	}

	groups := strings.Split(strings.TrimSpace(string(in)), "\n\n")
	highest := 0
	richestIdx := -1

	for i, group := range groups {
		total := 0
		for _, line := range strings.Split(group, "\n") {
			trimmed := strings.TrimSpace(line)
			if trimmed == "" {
				continue
			}
			val, err := strconv.Atoi(trimmed)
			if err != nil {
				return -1, -1, fmt.Errorf("parse calorie %q: %w", trimmed, err)
			}
			total += val
		}
		if total > highest {
			highest = total
			richestIdx = i
		}
	}
	return highest, richestIdx, nil
}

// doDay2 solves Advent of Code 2022 Day 2 (Part 1), scoring each rock-paper-
// scissors round in resourceFile using a lookup table.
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
