package repository

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/json"
	"errors"
	"finora/internal/domain"
	"finora/internal/repository/db"
	"finora/migrations"
	"fmt"
	_ "github.com/jackc/pgx/v5/stdlib"
	"os"
	"path/filepath"
	"sync"
)

var Missing = errors.New("missing")
var Conflict = errors.New("conflict")

type Store struct {
	dir string
	q   *db.Queries
	mu  sync.Mutex
}

func Open(dir, url string) (*Store, error) {
	s := &Store{dir: dir}
	if url == "" {
		return s, os.MkdirAll(dir, 0700)
	}
	pool, err := sql.Open("pgx", url)
	if err != nil {
		return nil, err
	}
	pool.SetMaxOpenConns(8)
	if _, err = pool.Exec(migrations.Schema); err != nil {
		return nil, err
	}
	s.q = db.New(pool)
	return s, nil
}
func (s *Store) path(email string) string {
	return filepath.Join(s.dir, fmt.Sprintf("%x.json", sha256.Sum256([]byte(email))))
}
func (s *Store) Load(ctx context.Context, email string) (u domain.User, err error) {
	var raw []byte
	if s.q != nil {
		r, e := s.q.Load(ctx, email)
		raw, err = r.Payload, e
	} else {
		raw, err = os.ReadFile(s.path(email))
	}
	if errors.Is(err, os.ErrNotExist) || errors.Is(err, sql.ErrNoRows) {
		return u, Missing
	}
	if err == nil {
		err = json.Unmarshal(raw, &u)
	}
	return
}
func (s *Store) Save(ctx context.Context, email string, u *domain.User) error {
	old := u.Revision
	u.Revision++
	raw, err := json.Marshal(u)
	if err != nil {
		return err
	}
	if s.q != nil {
		var n int64
		if old == 0 {
			n, err = s.q.Create(ctx, db.CreateParams{Email: email, Payload: raw})
		} else {
			n, err = s.q.Update(ctx, db.UpdateParams{Email: email, Payload: raw, Revision: old})
		}
		if err != nil {
			return err
		}
		if n == 0 {
			return Conflict
		}
		return nil
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	current, err := s.Load(ctx, email)
	if err != nil && err != Missing {
		return err
	}
	if current.Revision != old {
		return Conflict
	}
	f, err := os.CreateTemp(s.dir, "write-*")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name())
	_, err = f.Write(raw)
	if err == nil {
		err = f.Sync()
	}
	closeErr := f.Close()
	if err != nil {
		return err
	}
	if closeErr != nil {
		return closeErr
	}
	return os.Rename(f.Name(), s.path(email))
}
