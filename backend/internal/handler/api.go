package handler

import (
	"finora/internal/domain"
	"finora/internal/middleware"
	"finora/internal/repository"
	"finora/internal/usecase"
	"github.com/gin-gonic/gin"
	"net/http"
	"net/mail"
	"os"
	"strings"
	"sync"
	"time"
)

type session struct {
	email, salt string
	until       time.Time
}
type api struct {
	db       *repository.Store
	mu       sync.Mutex
	sessions map[string]session
}

func Router(db *repository.Store) *gin.Engine {
	a := &api{db: db, sessions: map[string]session{}}
	r := gin.New()
	r.SetTrustedProxies(nil)
	r.Use(gin.Recovery(), middleware.Guard())
	r.POST("/api/auth/:action", a.auth)
	r.GET("/api/book", a.book)
	r.PUT("/api/book", a.book)
	r.POST("/api/logout", func(c *gin.Context) { a.logout(c); c.JSON(200, gin.H{}) })
	return r
}
func issue(c *gin.Context, status int, msg string) { c.JSON(status, gin.H{"error": msg}) }
func fail(c *gin.Context, e error) {
	if e == repository.Conflict {
		issue(c, 409, "Dados alterados ou cadastro existente. Recarregue e confira.")
	} else {
		issue(c, 500, "Não foi possível acessar o armazenamento.")
	}
}
func send(c *gin.Context, email string, u domain.User, code string) {
	c.JSON(200, gin.H{"email": email, "data": u.Data, "revision": u.Revision, "code": code})
}
func (a *api) logout(c *gin.Context) {
	id, _ := c.Cookie("session")
	a.mu.Lock()
	delete(a.sessions, id)
	a.mu.Unlock()
	c.SetSameSite(http.SameSiteStrictMode)
	c.SetCookie("session", "", -1, "/", "", os.Getenv("SECURE_COOKIE") == "1", true)
}
func (a *api) auth(c *gin.Context) {
	var in struct{ Email, Name, Password, Code string }
	if c.ShouldBindJSON(&in) != nil {
		issue(c, 400, "Confira os campos.")
		return
	}
	email := strings.ToLower(strings.TrimSpace(in.Email))
	addr, e := mail.ParseAddress(email)
	if e != nil || addr.Address != email || len(email) > 254 || len([]rune(in.Password)) < 10 || len(in.Password) > 256 {
		issue(c, 400, "Confira o e-mail e use uma senha com ao menos 10 caracteres.")
		return
	}
	ctx := c.Request.Context()
	u, e := a.db.Load(ctx, email)
	if e != nil && e != repository.Missing {
		fail(c, e)
		return
	}
	code := ""
	switch c.Param("action") {
	case "register":
		if e == nil {
			fail(c, repository.Conflict)
			return
		}
		u.Data = domain.New(strings.TrimSpace(in.Name))
		if !u.Data.Valid() {
			issue(c, 400, "Informe seu nome.")
			return
		}
		code = usecase.Set(&u, in.Password)
	case "login":
		if !usecase.Verify(u, in.Password) || e != nil {
			issue(c, 401, "E-mail ou senha inválidos.")
			return
		}
	case "reset":
		if !usecase.Recover(u, strings.TrimSpace(in.Code)) || e != nil {
			issue(c, 401, "E-mail ou código inválidos.")
			return
		}
		code = usecase.Set(&u, in.Password)
	default:
		c.Status(404)
		return
	}
	if code != "" {
		if err := a.db.Save(ctx, email, &u); err != nil {
			fail(c, err)
			return
		}
	}
	a.logout(c)
	id := usecase.Token()
	a.mu.Lock()
	for k, s := range a.sessions {
		if time.Now().After(s.until) || s.email == email && s.salt != u.Salt {
			delete(a.sessions, k)
		}
	}
	a.sessions[id] = session{email, u.Salt, time.Now().Add(12 * time.Hour)}
	a.mu.Unlock()
	c.SetCookie("session", id, 43200, "/", "", os.Getenv("SECURE_COOKIE") == "1", true)
	send(c, email, u, code)
}
func (a *api) book(c *gin.Context) {
	id, _ := c.Cookie("session")
	a.mu.Lock()
	s, ok := a.sessions[id]
	a.mu.Unlock()
	if !ok || time.Now().After(s.until) {
		issue(c, 401, "Entre novamente.")
		return
	}
	ctx := c.Request.Context()
	u, err := a.db.Load(ctx, s.email)
	if err != nil {
		fail(c, err)
		return
	}
	if u.Salt != s.salt {
		issue(c, 401, "Entre novamente.")
		return
	}
	if c.Request.Method == "PUT" {
		var in struct {
			Email    string
			Revision int64
			Data     domain.Book
		}
		if c.ShouldBindJSON(&in) != nil || !in.Data.Valid() {
			issue(c, 400, "Verifique datas, valores e vínculos entre contas e cartões.")
			return
		}
		if in.Email != s.email || in.Revision != u.Revision {
			fail(c, repository.Conflict)
			return
		}
		u.Data = in.Data
		if err = a.db.Save(ctx, s.email, &u); err != nil {
			fail(c, err)
			return
		}
	}
	send(c, s.email, u, "")
}
