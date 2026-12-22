package contextcancel

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

// serve runs h in a goroutine and returns a channel closed when it returns.
func serve(h http.HandlerFunc, req *http.Request) (*httptest.ResponseRecorder, <-chan struct{}) {
	rec := httptest.NewRecorder()
	done := make(chan struct{})
	go func() {
		h(rec, req)
		close(done)
	}()
	return rec, done
}

func waitDone(t *testing.T, done <-chan struct{}) {
	t.Helper()
	select {
	case <-done:
	case <-time.After(5 * time.Second): // a hang guard, not part of the assertion
		t.Fatal("handler did not return")
	}
}

// #region tests
func TestCancelledCallerStopsTheQuery(t *testing.T) {
	store := NewGatedStore()
	ctx, cancel := context.WithCancel(context.Background())
	req := httptest.NewRequest(http.MethodGet, "/tasks/42", nil).WithContext(ctx)

	_, done := serve(GetTask(store, time.Hour), req)
	cancel()          // the client goes away
	waitDone(t, done) // returns without the store ever being released
	store.Release()

	if got := store.Finished(); got != 0 {
		t.Fatalf("query ran to completion %d time(s) after the caller cancelled", got)
	}
}

func TestDetachedContextKeepsWorking(t *testing.T) {
	store := NewGatedStore()
	ctx, cancel := context.WithCancel(context.Background())
	req := httptest.NewRequest(http.MethodGet, "/tasks/42", nil).WithContext(ctx)

	_, done := serve(GetTaskDetached(store), req)
	cancel()
	store.Release() // the handler only returns once the query finishes
	waitDone(t, done)

	if got := store.Finished(); got != 1 {
		t.Fatalf("finished = %d, want 1: the detached query should have kept running", got)
	}
}
// #endregion

func TestDeadlineMapsTo504(t *testing.T) {
	store := NewGatedStore() // never released: the deadline must fire
	req := httptest.NewRequest(http.MethodGet, "/tasks/42", nil)
	rec, done := serve(GetTask(store, 10*time.Millisecond), req)
	waitDone(t, done)
	if rec.Code != http.StatusGatewayTimeout {
		t.Fatalf("status = %d, want 504", rec.Code)
	}
}

func TestReleasedStoreReturns200(t *testing.T) {
	store := NewGatedStore()
	store.Release()
	req := httptest.NewRequest(http.MethodGet, "/tasks/42", nil)
	rec, done := serve(GetTask(store, time.Hour), req)
	waitDone(t, done)
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
}
