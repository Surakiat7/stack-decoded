package contextcancel

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"time"
)

// #region handler
// GetTask passes the request's context down, with a deadline on top.
func GetTask(store *GatedStore, timeout time.Duration) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), timeout)
		defer cancel()

		task, err := store.Find(ctx, 42)
		switch {
		case errors.Is(err, context.DeadlineExceeded):
			http.Error(w, "upstream timeout", http.StatusGatewayTimeout)
			return
		case errors.Is(err, context.Canceled):
			return // the caller left; nobody will read a response
		case err != nil:
			http.Error(w, "internal error", http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(task)
	}
}
// #endregion

// #region detached
// GetTaskDetached is the bug from the review case: it swaps in a fresh
// context, so the query keeps running after the caller has gone.
func GetTaskDetached(store *GatedStore) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		task, err := store.Find(context.Background(), 42)
		if err != nil {
			http.Error(w, "internal error", http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(task)
	}
}
// #endregion
