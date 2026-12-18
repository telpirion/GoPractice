package main

import (
	"flag"
	"fmt"
	"log"
	"os"
	"strings"
)

func main() {
	filePath := flag.String("file", "", "path to the text file to update")
	line := flag.String("line", "new line", "line to append to the file")
	flag.Parse()

	if *filePath == "" {
		fmt.Println("Usage: go run ./exercises/01-file-io -file path/to/file.txt -line \"hello\"")
		return
	}

	if err := appendLine(*filePath, *line); err != nil {
		log.Fatalf("appendLine failed: %v", err)
	}
	fmt.Printf("Appended line to %s\n", *filePath)
}

// appendLine reads filename, appends line on its own line, and writes the
// updated content back with standard readable permissions (0644).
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
