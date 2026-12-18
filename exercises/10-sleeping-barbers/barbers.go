// Package sleepingbarbers demonstrates Edsger Dijkstra's Sleeping Barbers
// problem using a mutex and sync.Cond condition variables.
// Reference: https://en.wikipedia.org/wiki/Sleeping_barber_problem
package sleepingbarbers

import (
	"fmt"
	"math/rand"
	"sync"
	"time"
)

type intQueue struct {
	nums []int
}

func (q *intQueue) Size() int { return len(q.nums) }

func (q *intQueue) Peek() int {
	if len(q.nums) == 0 {
		return -1
	}
	return q.nums[0]
}

func (q *intQueue) Enqueue(num int) {
	for _, existing := range q.nums {
		if existing == num {
			return
		}
	}
	q.nums = append(q.nums, num)
}

func (q *intQueue) Dequeue() int {
	if len(q.nums) == 0 {
		return -1
	}
	num := q.nums[0]
	q.nums = q.nums[1:]
	return num
}

type barberShop struct {
	haircutDuration      time.Duration
	maxWaitingChairs     int
	numBarbers           int
	waitingCustomers     intQueue
	availableBarbers     intQueue
	barberChairs         []int
	isChairActive        []bool
	isMoneyPaid          []bool
	lock                 sync.Mutex
	condCustomersWaiting *sync.Cond
	condCustomerServed   []*sync.Cond
	condBarberSleeping   []*sync.Cond
	condBarberPaid       []*sync.Cond
	served               int
	dropOff              int
	isQuittingTime       bool
}

func newShop(numBarbers, waitingChairs int, haircutDuration time.Duration) *barberShop {
	s := &barberShop{
		numBarbers:         numBarbers,
		maxWaitingChairs:   waitingChairs,
		haircutDuration:    haircutDuration,
		barberChairs:       make([]int, numBarbers),
		isChairActive:      make([]bool, numBarbers),
		isMoneyPaid:        make([]bool, numBarbers),
		condCustomerServed: make([]*sync.Cond, numBarbers),
		condBarberSleeping: make([]*sync.Cond, numBarbers),
		condBarberPaid:     make([]*sync.Cond, numBarbers),
	}
	s.condCustomersWaiting = sync.NewCond(&s.lock)
	for i := 0; i < numBarbers; i++ {
		s.barberChairs[i] = -1
		s.condCustomerServed[i] = sync.NewCond(&s.lock)
		s.condBarberSleeping[i] = sync.NewCond(&s.lock)
		s.condBarberPaid[i] = sync.NewCond(&s.lock)
		s.availableBarbers.Enqueue(i)
	}
	return s
}

// runSimulation simulates numCustomers arriving with numBarbers and
// numChairs waiting seats, returning how many were served versus dropped.
func runSimulation(numBarbers, numChairs, numCustomers int, haircutDuration time.Duration) (served, dropped int, err error) {
	if numBarbers <= 0 {
		return 0, 0, fmt.Errorf("numBarbers must be > 0, got %d", numBarbers)
	}
	if numChairs < 0 || numCustomers < 0 {
		return 0, 0, fmt.Errorf("numChairs and numCustomers must be >= 0")
	}

	shop := newShop(numBarbers, numChairs, haircutDuration)

	var barberWG sync.WaitGroup
	for id := 0; id < numBarbers; id++ {
		barberWG.Add(1)
		go barber(id, shop, &barberWG)
	}

	var customerWG sync.WaitGroup
	for id := 0; id < numCustomers; id++ {
		if haircutDuration > 0 {
			time.Sleep(time.Duration(rand.Intn(500)) * time.Microsecond)
		}
		customerWG.Add(1)
		go func(cid int) {
			defer customerWG.Done()
			if barberID := shop.visitShop(cid); barberID >= 0 {
				shop.leaveShop(cid, barberID)
			}
		}(id)
	}

	customerWG.Wait()
	shop.quit()
	barberWG.Wait()

	shop.lock.Lock()
	defer shop.lock.Unlock()
	return shop.served, shop.dropOff, nil
}

func (s *barberShop) quit() {
	s.lock.Lock()
	defer s.lock.Unlock()

	s.isQuittingTime = true
	for i := 0; i < s.numBarbers; i++ {
		s.condBarberSleeping[i].Signal()
	}
}

func (s *barberShop) visitShop(customerID int) int {
	s.lock.Lock()
	defer s.lock.Unlock()

	// If no barber is immediately free (or others are already queued ahead of
	// us), wait only when a waiting chair is open.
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

func (s *barberShop) leaveShop(_, barberID int) {
	s.lock.Lock()
	defer s.lock.Unlock()

	for s.isChairActive[barberID] {
		s.condCustomerServed[barberID].Wait()
	}
	s.isMoneyPaid[barberID] = true
	s.condBarberPaid[barberID].Signal()
}

// helloCustomer blocks until a customer sits in barberID's chair or the shop
// closes, returning false when the barber should exit.
func (s *barberShop) helloCustomer(barberID int) bool {
	s.lock.Lock()
	defer s.lock.Unlock()

	for s.barberChairs[barberID] < 0 && !s.isQuittingTime {
		s.condBarberSleeping[barberID].Wait()
	}
	return s.barberChairs[barberID] >= 0
}

func (s *barberShop) byeCustomer(barberID int) {
	s.lock.Lock()
	defer s.lock.Unlock()

	s.isChairActive[barberID] = false
	s.condCustomerServed[barberID].Signal()

	for !s.isMoneyPaid[barberID] {
		s.condBarberPaid[barberID].Wait()
	}

	s.served++
	s.barberChairs[barberID] = -1
	s.isMoneyPaid[barberID] = false
	s.availableBarbers.Enqueue(barberID)
	// Broadcast so the customer at the front of the FIFO queue wakes up.
	s.condCustomersWaiting.Broadcast()
}

func barber(id int, shop *barberShop, wg *sync.WaitGroup) {
	defer wg.Done()
	for {
		if !shop.helloCustomer(id) {
			return
		}
		time.Sleep(shop.haircutDuration)
		shop.byeCustomer(id)
	}
}
