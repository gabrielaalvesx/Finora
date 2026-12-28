package domain

import (
	"bytes"
	"encoding/base64"
	"net/http"
	"strings"
	"time"
)

type Account struct {
	ID, Name string
	Balance  int64
}
type Card struct {
	ID, Name, Account string
	Limit             int64
	Due, Close        int
}
type Goal struct {
	ID, Name, Date string
	Target, Saved  int64
}
type Budget struct {
	Month, Category string
	Limit           int64
}
type Entry struct {
	ID, Name, Date, Category, Account, Card string
	Amount                                  int64
	Paid, Repeat                            bool
	Skip                                    []string
}
type Book struct {
	Name, Photo string
	Accounts    []Account
	Cards       []Card
	Goals       []Goal
	Budgets     []Budget
	Entries     []Entry
}
type User struct {
	Revision             int64
	Hash, Salt, Recovery string
	Data                 Book
}

func New(name string) Book {
	return Book{name, "", []Account{{"base", "Conta principal", 0}}, []Card{}, []Goal{}, []Budget{}, []Entry{}}
}
func ok(s string) bool { return len(s) <= 180 && strings.TrimSpace(s) != "" }
func date(s string) bool {
	d, e := time.Parse("2006-01-02", s)
	return e == nil && d.Year() >= 1900 && d.Year() <= 2200
}

const Max int64 = 99999999999

func (b Book) Valid() bool {
	if !ok(b.Name) || len(b.Photo) > 300000 || len(b.Accounts) == 0 || len(b.Entries) > 30000 || b.Cards == nil || b.Goals == nil || b.Budgets == nil || b.Entries == nil {
		return false
	}
	if b.Photo != "" {
		raw, e := base64.StdEncoding.DecodeString(strings.TrimPrefix(b.Photo, "data:image/jpeg;base64,"))
		if e != nil || !strings.HasPrefix(b.Photo, "data:image/jpeg;base64,") || http.DetectContentType(raw) != "image/jpeg" || !bytes.HasPrefix(raw, []byte{255, 216}) {
			return false
		}
	}
	seen := map[string]bool{}
	unique := func(id string) bool {
		if !ok(id) || seen[id] {
			return false
		}
		seen[id] = true
		return true
	}
	accounts := map[string]bool{}
	cards := map[string]string{}
	for _, a := range b.Accounts {
		if !unique(a.ID) || !ok(a.Name) || a.Balance < -Max || a.Balance > Max {
			return false
		}
		accounts[a.ID] = true
	}
	for _, c := range b.Cards {
		if !unique(c.ID) || !ok(c.Name) || !accounts[c.Account] || c.Due < 1 || c.Due > 31 || c.Close < 1 || c.Close > 31 || c.Limit < 1 || c.Limit > Max {
			return false
		}
		cards[c.ID] = c.Account
	}
	for _, g := range b.Goals {
		if !unique(g.ID) || !ok(g.Name) || !date(g.Date) || g.Target < 1 || g.Target > Max || g.Saved < 0 || g.Saved > Max {
			return false
		}
	}
	for _, v := range b.Budgets {
		if !date(v.Month+"-01") || !ok(v.Category) || !unique("budget:"+v.Month+v.Category) || v.Limit < 1 || v.Limit > Max {
			return false
		}
	}
	for _, e := range b.Entries {
		if !unique(e.ID) || !ok(e.Name) || !date(e.Date) || !ok(e.Category) || !accounts[e.Account] || e.Amount == 0 || e.Amount > Max || e.Amount < -Max || e.Card != "" && (cards[e.Card] != e.Account || e.Amount > 0) || e.Repeat && e.Card != "" {
			return false
		}
		for _, s := range e.Skip {
			if !date(s + "-01") {
				return false
			}
		}
	}
	return true
}
