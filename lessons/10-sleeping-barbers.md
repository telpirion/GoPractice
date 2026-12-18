---
id: 10-sleeping-barbers
number: 10
title: The Sleeping Barbers Problem
subtitle: Coordinating barbers and customers with sync.Cond, loop wait guards, FIFO fairness, and clean shutdown
group: Concurrency & CLI
exercise: exercises/10-sleeping-barbers
run: go test -race -v ./exercises/10-sleeping-barbers
test: go test -race -v ./exercises/10-sleeping-barbers
estimated_minutes: 20
tags: [concurrency, sync-cond, mutex, deadlock, dijkstra]
optional: false
---

## Goal

Simulate Edsger Dijkstra's classic **Sleeping Barbers** synchronization problem with `numBarbers` barbers, `numChairs` waiting seats, and `numCustomers` arriving customers using a monitor (`sync.Mutex` + `sync.Cond`), returning exact `served` and `dropped` counts with zero deadlocks or races (originally `sleepings-barbers`).

## Core concepts

- **Always wrap `cond.Wait()` in a `for` loop, never an `if`:** When `cond.Wait()` returns, it has re-acquired the mutex, *not* proved that your condition still holds (another goroutine may have consumed the resource first, or a wakeup may be spurious). Re-check the predicate in a `for` loop every single time.
- **Pair `s.lock.Lock()` with `defer s.lock.Unlock()`:** Early returns inside a locked method are one of the easiest ways to introduce a deadlock. `defer` guarantees the lock releases on every exit path.
- **`Signal()` vs. `Broadcast()`:** Use `Signal()` when *any* single waiter can proceed (or when the condition variable belongs to one specific barber, like `condBarberSleeping[id]`). Use `Broadcast()` when multiple waiters share one condition variable with different predicates -- here, waiting customers check `s.waitingCustomers.Peek() != customerID` so they enter strictly FIFO.
- **Symmetric shutdown with two `WaitGroup`s:** Wait for all *customer* goroutines to finish first, call `shop.quit()` to set `isQuittingTime = true` and wake sleeping barbers, and then wait for all *barber* goroutines to exit before returning. That guarantees zero leaked goroutines under `-race`.
- **Never copy a `sync.Mutex` after use:** Returning `*barberShop` from `newShop` ensures every goroutine shares the exact same mutex instance.

## Code walkthrough

Here is the customer waiting-room handshake (`visitShop`) and the barber wake-up check (`helloCustomer`):

```go
func (s *barberShop) visitShop(customerID int) int {
	s.lock.Lock()
	defer s.lock.Unlock()

	if s.availableBarbers.Size() == 0 || s.waitingCustomers.Size() > 0 {
		if s.waitingCustomers.Size() >= s.maxWaitingChairs {
			s.dropOff++
			return -1
		}
		s.waitingCustomers.Enqueue(customerID)
		for s.availableBarbers.Size() == 0 || s.waitingCustomers.Peek() != customerID {
			s.condCustomersWaiting.Wait()
		}
		s.waitingCustomers.Dequeue()
	}

	barberID := s.availableBarbers.Dequeue()
	s.barberChairs[barberID] = customerID
	s.isChairActive[barberID] = true
	s.isMoneyPaid[barberID] = false
	s.condBarberSleeping[barberID].Signal()
	return barberID
}
```

Checking `s.availableBarbers.Size() == 0 || s.waitingCustomers.Size() > 0` prevents a newly arriving customer from cutting in front of a customer who was just woken up from the waiting queue.

## What broke first (common pitfalls)

- **Returning without unlocking in `helloCustomer`:** The original code wrote:
  ```go
  if s.isQuittingTime {
      return
  }
  ```
  The very first barber to wake up on shutdown exited while *still holding `s.lock`*, deadlocking every remaining barber forever. Adding `defer s.lock.Unlock()` and returning a `bool` (`false` = exit) fixes it cleanly.
- **Unlocked reads of `shop.isQuittingTime` and `shop.dropOff`:** `barber()` checked `if shop.isQuittingTime` outside the mutex, and `barbers()` printed `shop.dropOff` while barber goroutines were still running -- both are data races under `-race`.
- **`if` instead of `for` around `condCustomersWaiting.Wait()`:** Under contention or spurious wakeups, a customer could wake up when `availableBarbers` was empty, dequeue `-1`, and panic indexing `barberChairs[-1]`.
- **Single-waiter `Signal()` with FIFO dequeue:** Waking an arbitrary waiting customer while dequeuing the head of `waitingCustomers` can mix up queue identity; checking `Peek() != customerID` plus `Broadcast()` keeps the queue strictly FIFO.
- **Not waiting for barber goroutines to exit:** Waiting on `barberWG` guarantees every barber exits before the test ends.

## Run and test

```bash
go test -race -v ./exercises/10-sleeping-barbers
```

## Stretch exercises

1. Add a customer-side `context.Context` timeout so a customer who waits longer than `maxWait` leaves the waiting room cleanly without leaving a stale ID in `waitingCustomers`.
2. Re-implement the same simulation using only buffered channels (one `chan customerReq` of capacity `maxWaitingChairs` and `select` with `default` for drop-offs) and compare line count and readability.

## References

- [Wikipedia: Sleeping barber problem](https://en.wikipedia.org/wiki/Sleeping_barber_problem)
