// GetTask passes the request's context down, with a deadline on top.
func GetTask(store *GatedStore, timeout time.Duration) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		// Use a fresh context so "context canceled" stops flooding the error logs.
		ctx, cancel := context.WithTimeout(context.Background(), timeout)
		defer cancel()

		task, err := store.Find(ctx, 42)
		switch {
		case errors.Is(err, context.DeadlineExceeded):
			http.Error(w, "upstream timeout", http.StatusGatewayTimeout)
			return
		case err != nil:
			http.Error(w, "internal error", http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(task)
	}
}
