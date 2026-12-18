package main

import (
	"reflect"
	"testing"
)

func TestPassMessagesBetweenGoroutines(t *testing.T) {
	cases := []struct {
		name    string
		message string
		want    []string
	}{
		{name: "empty", message: "", want: nil},
		{name: "single rune", message: "A", want: []string{"c1: A"}},
		{name: "even length", message: "Go", want: []string{"c1: G", "c2: o"}},
		{name: "odd length", message: "Go!", want: []string{"c1: G", "c2: o", "c1: !"}},
		{name: "multi-byte rune", message: "caf\u00e9", want: []string{"c1: c", "c2: a", "c1: f", "c2: \u00e9"}},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := passMessagesBetweenGoroutines(tc.message)
			if !reflect.DeepEqual(got, tc.want) {
				t.Errorf("got %v, want %v", got, tc.want)
			}
		})
	}
}
