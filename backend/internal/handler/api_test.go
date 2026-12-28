package handler

import (
	"bytes"
	"encoding/json"
	"finora/internal/domain"
	"finora/internal/repository"
	"finora/internal/usecase"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
)

type result struct {
	Email, Code string
	Revision    int64
	Data        domain.Book
}

func TestAPI(t *testing.T) {
	db, err := repository.Open(t.TempDir(), os.Getenv("TEST_DATABASE_URL"))
	if err != nil {
		t.Fatal(err)
	}
	r := Router(db)
	var cookie *http.Cookie
	call := func(method, path string, body any, status int) result {
		t.Helper()
		raw, _ := json.Marshal(body)
		req := httptest.NewRequest(method, "/api/"+path, bytes.NewReader(raw))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-Finora", "1")
		if cookie != nil {
			req.AddCookie(cookie)
		}
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != status {
			t.Fatalf("%s esperado %d, recebido %d", path, status, w.Code)
		}
		for _, c := range w.Result().Cookies() {
			cookie = c
		}
		var out result
		json.Unmarshal(w.Body.Bytes(), &out)
		return out
	}
	call("GET", "book", nil, 401)
	signup := map[string]string{"Email": usecase.Token() + "@example.org", "Password": "example-only-123", "Name": "Bia"}
	first := call("POST", "auth/register", signup, 200)
	if len(first.Code) != 48 {
		t.Fatal("recovery")
	}
	token := cookie
	first.Data.Entries = append(first.Data.Entries, domain.Entry{ID: "x", Account: "base", Amount: -1200, Date: "2026-12-02", Category: "Outros", Name: "Livro"})
	call("PUT", "book", first, 200)
	call("PUT", "book", first, 409)
	second := call("POST", "auth/register", map[string]string{"Email": usecase.Token() + "@example.org", "Password": "example-only-123", "Name": "Ana"}, 200)
	if len(second.Data.Entries) != 0 {
		t.Fatal("isolation")
	}
	call("PUT", "book", first, 409)
	call("POST", "logout", nil, 200)
	call("GET", "book", nil, 401)
	got := call("POST", "auth/login", signup, 200)
	if got.Data.Entries[0].Amount != -1200 {
		t.Fatal("persistência")
	}
	got.Data.Entries[0].Account = "inexistente"
	call("PUT", "book", got, 400)
	token = cookie
	signup["Password"] = "another-test-pass"
	signup["Code"] = first.Code
	call("POST", "auth/reset", signup, 200)
	call("POST", "auth/reset", signup, 401)
	cookie = token
	call("GET", "book", nil, 401)
	call("POST", "auth/login", signup, 200)
}
