package nlpconverter

import "testing"

func TestIntegerToWordedString(t *testing.T) {
	cases := []struct {
		input uint
		want  string
	}{
		{0, "zero"},
		{1, "one"},
		{2, "two"},
		{7, "seven"},
		{9, "nine"},
		{10, "ten"},
		{11, "eleven"},
		{13, "thirteen"},
		{17, "seventeen"},
		{19, "nineteen"},
		{21, "twenty-one"},
		{30, "thirty"},
		{45, "forty-five"},
		{77, "seventy-seven"},
		{80, "eighty"},
		{100, "one-hundred"},
		{300, "three-hundred"},
		{402, "four-hundred two"},
		{560, "five-hundred sixty"},
		{756, "seven-hundred fifty-six"},
		{1000, "one-thousand"},
		{1001, "one-thousand, one"},
		{3013, "three-thousand, thirteen"},
		{4100, "four-thousand, one-hundred"},
		{7068, "seven-thousand, sixty-eight"},
		{9999, "nine-thousand, nine-hundred ninety-nine"},
	}

	for _, tc := range cases {
		got, err := IntegerToWordedString(tc.input)
		if err != nil {
			t.Errorf("IntegerToWordedString(%d) unexpected error: %v", tc.input, err)
			continue
		}
		if got != tc.want {
			t.Errorf("IntegerToWordedString(%d) = %q, want %q", tc.input, got, tc.want)
		}
	}
}

func TestIntegerToWordedStringOutOfRange(t *testing.T) {
	if _, err := IntegerToWordedString(10000); err == nil {
		t.Error("expected an error for input >= 10000")
	}
}
