package quicksort

import (
	"slices"
	"testing"
)

func TestSort(t *testing.T) {
	t.Skip("TODO: implement exercises/16-quicksort/quicksort.go, then remove this skip")

	cases := []struct {
		name string
		in   []int
		want []int
	}{
		{"empty", nil, nil},
		{"single", []int{42}, []int{42}},
		{"already sorted", []int{1, 2, 3, 4}, []int{1, 2, 3, 4}},
		{"reverse", []int{9, 7, 5, 3, 1}, []int{1, 3, 5, 7, 9}},
		{"all equal", []int{4, 4, 4, 4}, []int{4, 4, 4, 4}},
		{"mixed", []int{3, 1, 4, 1, 5, 9, 2, 6}, []int{1, 1, 2, 3, 4, 5, 6, 9}},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			data := slices.Clone(tc.in)
			Sort(data)
			if !slices.Equal(data, tc.want) {
				t.Errorf("Sort(%v) -> %v, want %v", tc.in, data, tc.want)
			}
		})
	}
}
