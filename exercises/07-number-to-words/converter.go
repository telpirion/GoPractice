package nlpconverter

import (
	"fmt"
	"strings"
)

var (
	onesWords = [...]string{
		"zero", "one", "two", "three", "four",
		"five", "six", "seven", "eight", "nine",
	}
	teenWords = [...]string{
		"ten", "eleven", "twelve", "thirteen", "fourteen",
		"fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
	}
	tensWords = [...]string{
		"", "", "twenty", "thirty", "forty",
		"fifty", "sixty", "seventy", "eighty", "ninety",
	}
)

// IntegerToWordedString converts an unsigned integer in [0, 9999] into its
// English representation (for example, 7068 -> "seven-thousand, sixty-eight").
func IntegerToWordedString(number uint) (string, error) {
	if number >= 10000 {
		return "", fmt.Errorf("number %d is out of supported range [0, 9999]", number)
	}
	if number == 0 {
		return onesWords[0], nil
	}

	thousands := number / 1000
	hundreds := (number % 1000) / 100
	remainder := number % 100

	var lowParts []string
	if hundreds > 0 {
		lowParts = append(lowParts, onesWords[hundreds]+"-hundred")
	}

	switch {
	case remainder >= 20:
		tens := remainder / 10
		ones := remainder % 10
		if ones == 0 {
			lowParts = append(lowParts, tensWords[tens])
		} else {
			lowParts = append(lowParts, tensWords[tens]+"-"+onesWords[ones])
		}
	case remainder >= 10:
		lowParts = append(lowParts, teenWords[remainder-10])
	case remainder > 0:
		lowParts = append(lowParts, onesWords[remainder])
	}

	low := strings.Join(lowParts, " ")
	if thousands == 0 {
		return low, nil
	}
	head := onesWords[thousands] + "-thousand"
	if low == "" {
		return head, nil
	}
	return head + ", " + low, nil
}
