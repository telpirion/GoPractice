package main

import (
	"fmt"
	"sync"
)

func main() {
	for _, line := range passMessagesBetweenGoroutines("Hello there") {
		fmt.Println(line)
	}
}

// passMessagesBetweenGoroutines alternates emitting each rune of message
// across two goroutines synchronized by unbuffered channels.
func passMessagesBetweenGoroutines(message string) []string {
	runes := []rune(message)
	if len(runes) == 0 {
		return nil
	}

	c1 := make(chan int)
	c2 := make(chan int)
	out := make(chan string)

	var wg sync.WaitGroup
	wg.Add(2)
	go relay(runes, "c1", c1, c2, out, &wg)
	go relay(runes, "c2", c2, c1, out, &wg)

	// Close out only after both worker goroutines have exited.
	go func() {
		wg.Wait()
		close(out)
	}()

	c1 <- 0

	lines := make([]string, 0, len(runes))
	for s := range out {
		lines = append(lines, s)
	}
	return lines
}

func relay(runes []rune, name string, in <-chan int, other chan<- int, out chan<- string, wg *sync.WaitGroup) {
	defer wg.Done()

	for i := range in {
		if i >= len(runes) {
			// Signal the peer to stop; we are the sole sender on other.
			close(other)
			return
		}
		out <- fmt.Sprintf("%s: %c", name, runes[i])
		other <- i + 1
	}
}
