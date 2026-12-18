package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"log"
	"os"
)

func main() {
	filePath := flag.String("file", "", "path to the JSON object file")
	key := flag.String("key", "updated", "top-level key to set")
	value := flag.String("value", "true", "string value to assign")
	flag.Parse()

	if *filePath == "" {
		fmt.Println("Usage: go run ./exercises/02-json-files -file path/to/data.json -key test -value hello")
		return
	}

	if err := updateJSONKey(*filePath, *key, *value); err != nil {
		log.Fatalf("updateJSONKey failed: %v", err)
	}
	fmt.Printf("Set %q in %s\n", *key, *filePath)
}

// updateJSONKey reads a JSON object from filename, sets key to value, and
// writes the pretty-printed JSON back to filename.
func updateJSONKey(filename, key, value string) error {
	raw, err := os.ReadFile(filename)
	if err != nil {
		return fmt.Errorf("read %s: %w", filename, err)
	}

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

	if err := os.WriteFile(filename, encoded, 0o644); err != nil {
		return fmt.Errorf("write %s: %w", filename, err)
	}
	return nil
}
