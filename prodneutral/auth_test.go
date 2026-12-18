package prodneutral

import (
	"os"
	"testing"
)

func TestWithADC(t *testing.T) {
	if err := withADCCredentials(); err != nil {
		t.Errorf("auth: couldn't construct client: %v", err)
	}
}

func TestWithManualCredentials(t *testing.T) {
	credPath := os.Getenv("GOOGLE_APPLICATION_CREDENTIALS")
	if credPath == "" {
		t.Skip("set GOOGLE_APPLICATION_CREDENTIALS to run manual credentials test")
	}
	if err := withManualCredentials(credPath); err != nil {
		t.Errorf("auth: couldn't construct client: %v", err)
	}
}
