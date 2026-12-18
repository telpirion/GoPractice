package main

import (
	"fmt"
	"math/rand"
	"sync"
	"time"
)

type callbackFunc func(stat QueueStatus)

// QueueStatus holds the payload and resulting status code passed to a callback.
type QueueStatus struct {
	Status int
	Datum  any
}

type queueOperation struct {
	status QueueStatus
	fn     callbackFunc
}

// Queue dispatches callback operations asynchronously and waits for all
// in-flight work to finish on Close.
type Queue struct {
	mu   sync.Mutex
	ops  []queueOperation
	wg   sync.WaitGroup
	work func() int
}

// Do enqueues datum with callback fn and launches a goroutine to process it.
func (q *Queue) Do(datum any, fn callbackFunc) {
	op := queueOperation{
		status: QueueStatus{Datum: datum},
		fn:     fn,
	}

	q.mu.Lock()
	q.ops = append(q.ops, op)
	q.wg.Add(1)
	q.mu.Unlock()

	go q.execute()
}

func (q *Queue) dequeue() (queueOperation, bool) {
	q.mu.Lock()
	defer q.mu.Unlock()

	if len(q.ops) == 0 {
		return queueOperation{}, false
	}
	op := q.ops[0]
	q.ops[0] = queueOperation{} // avoid retaining references in the backing array
	q.ops = q.ops[1:]
	return op, true
}

func (q *Queue) execute() {
	defer q.wg.Done()

	op, ok := q.dequeue()
	if !ok {
		return
	}

	workFn := q.work
	if workFn == nil {
		workFn = fakeBlockingCall
	}
	op.status.Status = workFn()
	if op.fn != nil {
		op.fn(op.status)
	}
}

// Close blocks until every queued callback has completed.
func (q *Queue) Close() {
	q.wg.Wait()
}

func fakeBlockingCall() int {
	// Since Go 1.20, top-level math/rand functions are automatically seeded
	// and safe for concurrent use by multiple goroutines.
	status := rand.Intn(10)
	delay := time.Duration(rand.Int63n(2000)) * time.Microsecond
	time.Sleep(delay)
	return status
}

func main() {
	var q Queue
	var printMu sync.Mutex

	fn := func(s QueueStatus) {
		printMu.Lock()
		defer printMu.Unlock()
		fmt.Printf("Callback: datum=%v status=%d\n", s.Datum, s.Status)
	}

	q.Do("one", fn)
	q.Do("two", fn)
	q.Do("three", fn)
	q.Close()
}
