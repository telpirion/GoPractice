package mergesort

import (
	"slices"
	"testing"
)

func TestSort(t *testing.T) {
	t.Skip("TODO: implement exercises/15-merge-sort/mergesort.go, then remove this skip")

	cases := []struct {
		name string
		in   []int
		want []int
	}{
		{"empty", nil, nil},
		{"single", []int{7}, []int{7}},
		{"already sorted", []int{1, 2, 3, 4}, []int{1, 2, 3, 4}},
		{"reverse", []int{5, 4, 3, 2, 1}, []int{1, 2, 3, 4, 5}},
		{"duplicates", []int{3, 1, 2, 3, 1}, []int{1, 1, 2, 3, 3}},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			orig := slices.Clone(tc.in)
			got := Sort(tc.in)
			if !slices.Equal(got, tc.want) {
				t.Errorf("Sort(%v) = %v, want %v", tc.in, got, tc.want)
			}
			if !slices.Equal(tc.in, orig) {
				t.Errorf("Sort mutated caller slice: got %v, want %v", tc.in, orig)
			}
		})
	}
}
