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
