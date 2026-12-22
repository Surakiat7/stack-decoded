// Package contextcancel is the Stack Decoded Go 06 example: carrying the
// request context down to the "database" so work stops when the caller leaves.
package contextcancel

import (
	"context"
	"sync/atomic"
)

type Task struct {
	ID    int    `json:"id"`
	Title string `json:"title"`
}

// GatedStore stands in for a slow database. A query finishes only when the
// test calls Release, so tests control timing without sleeping.
type GatedStore struct {
	release  chan struct{}
	finished atomic.Int32
}

func NewGatedStore() *GatedStore { return &GatedStore{release: make(chan struct{})} }

// Release lets every pending and future query finish.
func (s *GatedStore) Release() { close(s.release) }

// Finished reports how many queries ran to completion.
func (s *GatedStore) Finished() int32 { return s.finished.Load() }

// #region find
// Find waits for the "database" or for ctx to be done, whichever comes first.
func (s *GatedStore) Find(ctx context.Context, id int) (Task, error) {
	select {
	case <-s.release:
		s.finished.Add(1)
		return Task{ID: id, Title: "Review checkout"}, nil
	case <-ctx.Done():
		return Task{}, ctx.Err() // context.Canceled or context.DeadlineExceeded
	}
}
// #endregion
