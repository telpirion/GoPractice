package main

import (
	"fmt"
	"log"
	"net/http"
	"time"
)

func main() {
	srv := &http.Server{
		Addr:              "127.0.0.1:8000",
		Handler:           newMux(),
		ReadHeaderTimeout: 5 * time.Second,
	}
	log.Printf("Listening on http://%s", srv.Addr)
	log.Fatal(srv.ListenAndServe())
}

func newMux() *http.ServeMux {
	mux := http.NewServeMux()
	mux.HandleFunc("/", handler)
	return mux
}

func handler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	fmt.Fprintf(w, "URL.Path = %q\n", r.URL.Path)
}
