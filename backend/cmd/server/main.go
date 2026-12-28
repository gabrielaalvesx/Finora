package main

import (
	"embed"
	"finora/internal/handler"
	"finora/internal/repository"
	"github.com/gin-gonic/gin"
	"io/fs"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"
)

//go:embed web
var web embed.FS

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))
	home, err := os.UserConfigDir()
	if err != nil {
		panic(err)
	}
	dir := os.Getenv("FINORA_DIR")
	if dir == "" {
		dir = filepath.Join(home, "Finora", "dados")
	}
	db, err := repository.Open(dir, os.Getenv("DATABASE_URL"))
	if err != nil {
		slog.Error("Falha ao abrir banco. Verifique a configuração.")
		os.Exit(1)
	}
	gin.SetMode(gin.ReleaseMode)
	r := handler.Router(db)
	files, _ := fs.Sub(web, "web")
	static := http.FileServer(http.FS(files))
	r.NoRoute(func(c *gin.Context) {
		if c.Request.Method != "GET" {
			c.Status(404)
			return
		}
		static.ServeHTTP(c.Writer, c.Request)
	})
	addr := os.Getenv("LISTEN")
	if addr == "" {
		addr = "127.0.0.1:8787"
	}
	ln, err := net.Listen("tcp", addr)
	if err != nil {
		panic(err)
	}
	slog.Info("Finora pronto", "url", "http://"+addr)
	if runtime.GOOS == "windows" {
		exec.Command("rundll32", "url.dll,FileProtocolHandler", "http://"+addr).Start()
	}
	srv := http.Server{Handler: r, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 30 * time.Second, WriteTimeout: 30 * time.Second, IdleTimeout: time.Minute}
	if err = srv.Serve(ln); err != nil {
		panic(err)
	}
}
