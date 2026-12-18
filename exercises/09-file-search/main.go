package main

import (
	"flag"
	"fmt"
	"io/fs"
	"log"
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"sort"
	"strings"
	"sync"
)

var allowedExtensions = map[string]bool{
	"ipynb": true,
	"md":    true,
	"txt":   true,
	"py":    true,
	"java":  true,
	"js":    true,
	"tf":    true,
	"ts":    true,
	"go":    true,
	"xml":   true,
	"yaml":  true,
	"yml":   true,
	"json":  true,
	"sh":    true,
}

const spacePattern = `([-_]|\s*\n\s*(#|//)\s*|\s*",[\s\n]*"\s*|\s*)`

type compiledTerm struct {
	raw string
	re  *regexp.Regexp
}

// Match records a single search term hitting a single file path (relative to repoDir).
type Match struct {
	Term string
	Path string
}

func main() {
	repoPath := flag.String("repo", ".", "path to the directory to search")
	searchString := flag.String("search", "", "comma-separated terms to search for")
	outputFile := flag.String("output", "", "optional path to write CSV match results")
	flag.Parse()

	if strings.TrimSpace(*searchString) == "" {
		log.Fatal("please provide --search with one or more comma-separated terms")
	}

	matches, err := searchRepo(*repoPath, *searchString)
	if err != nil {
		log.Fatalf("search failed: %v", err)
	}

	for _, m := range matches {
		fmt.Printf("!,%s,%s\n", m.Term, m.Path)
	}
	if *outputFile != "" {
		if err := writeMatches(*outputFile, matches); err != nil {
			log.Fatalf("write output: %v", err)
		}
	}
}

func shouldReadFile(path string) bool {
	base := filepath.Base(path)
	if base == ".DS_Store" {
		return false
	}
	if base == "Dockerfile" {
		return true
	}
	ext := strings.TrimPrefix(strings.ToLower(filepath.Ext(base)), ".")
	return allowedExtensions[ext]
}

func compileTerms(rawTerms string) ([]compiledTerm, error) {
	var terms []compiledTerm
	for _, part := range strings.Split(rawTerms, ",") {
		term := strings.TrimSpace(part)
		if term == "" {
			continue
		}
		tokens := strings.Fields(term)
		escaped := make([]string, len(tokens))
		for i, tok := range tokens {
			escaped[i] = regexp.QuoteMeta(tok)
		}
		re, err := regexp.Compile(strings.Join(escaped, spacePattern))
		if err != nil {
			return nil, fmt.Errorf("compile term %q: %w", term, err)
		}
		terms = append(terms, compiledTerm{raw: term, re: re})
	}
	if len(terms) == 0 {
		return nil, fmt.Errorf("no non-empty search terms provided")
	}
	return terms, nil
}

// searchRepo walks repoDir once without calling os.Chdir, compiles each term
// once, and scans matching source files concurrently with bounded parallelism.
func searchRepo(repoDir, rawTerms string) ([]Match, error) {
	terms, err := compileTerms(rawTerms)
	if err != nil {
		return nil, err
	}

	var files []string
	err = filepath.WalkDir(repoDir, func(path string, d fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if d.IsDir() {
			if d.Name() == ".git" {
				return filepath.SkipDir
			}
			return nil
		}
		if shouldReadFile(path) {
			files = append(files, path)
		}
		return nil
	})
	if err != nil {
		return nil, fmt.Errorf("walk %s: %w", repoDir, err)
	}

	workers := runtime.NumCPU()
	if workers < 1 {
		workers = 1
	}
	sem := make(chan struct{}, workers)

	var (
		wg      sync.WaitGroup
		mu      sync.Mutex
		matches []Match
	)

	for _, filePath := range files {
		wg.Add(1)
		sem <- struct{}{}
		go func(fp string) {
			defer wg.Done()
			defer func() { <-sem }()

			data, readErr := os.ReadFile(fp)
			if readErr != nil {
				return
			}
			rel, relErr := filepath.Rel(repoDir, fp)
			if relErr != nil {
				rel = fp
			}
			rel = filepath.ToSlash(rel)

			var local []Match
			for _, term := range terms {
				if term.re.Match(data) {
					local = append(local, Match{Term: term.raw, Path: rel})
				}
			}
			if len(local) > 0 {
				mu.Lock()
				matches = append(matches, local...)
				mu.Unlock()
			}
		}(filePath)
	}
	wg.Wait()

	sort.Slice(matches, func(i, j int) bool {
		if matches[i].Term != matches[j].Term {
			return matches[i].Term < matches[j].Term
		}
		return matches[i].Path < matches[j].Path
	})
	return matches, nil
}

func writeMatches(outputPath string, matches []Match) error {
	var b strings.Builder
	for _, m := range matches {
		fmt.Fprintf(&b, "!,%s,%s\n", m.Term, m.Path)
	}
	return os.WriteFile(outputPath, []byte(b.String()), 0o644)
}
