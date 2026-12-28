package middleware

import (
	"github.com/gin-gonic/gin"
	"log/slog"
	"net/http"
	"strings"
	"sync"
	"time"
)

type bucket struct {
	n     int
	until time.Time
}

func Guard() gin.HandlerFunc {
	hits := map[string]bucket{}
	var mu sync.Mutex
	return func(c *gin.Context) {
		t := time.Now()
		r := c.Request
		c.Header("X-Content-Type-Options", "nosniff")
		c.Header("X-Frame-Options", "DENY")
		c.Header("Referrer-Policy", "no-referrer")
		c.Header("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
		if !strings.HasPrefix(r.URL.Path, "/api/") {
			c.Next()
			return
		}
		c.Header("Cache-Control", "no-store")
		defer func() {
			slog.Info("http", "route", c.FullPath(), "status", c.Writer.Status(), "ms", time.Since(t).Milliseconds())
		}()
		if r.Header.Get("X-Finora") != "1" || r.Header.Get("Sec-Fetch-Site") == "cross-site" {
			c.AbortWithStatus(403)
			return
		}
		r.Body = http.MaxBytesReader(c.Writer, r.Body, 12<<20)
		key := c.RemoteIP()
		limit := 240
		if strings.HasPrefix(r.URL.Path, "/api/auth/") {
			key += "/auth"
			limit = 20
		}
		mu.Lock()
		b := hits[key]
		if t.After(b.until) {
			b = bucket{0, t.Add(time.Minute)}
		}
		b.n++
		hits[key] = b
		mu.Unlock()
		if b.n > limit {
			c.AbortWithStatusJSON(429, gin.H{"error": "Muitas tentativas. Aguarde um minuto."})
			return
		}
		c.Next()
	}
}
