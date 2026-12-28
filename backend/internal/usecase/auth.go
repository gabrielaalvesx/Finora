package usecase

import (
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"finora/internal/domain"
	"golang.org/x/crypto/argon2"
)

func Token() string {
	b := make([]byte, 24)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b)
}
func hash(p, s string) string {
	return hex.EncodeToString(argon2.IDKey([]byte(p), []byte(s), 2, 32768, 2, 32))
}
func digest(s string) string { v := sha256.Sum256([]byte(s)); return hex.EncodeToString(v[:]) }
func Set(u *domain.User, p string) string {
	u.Salt = Token()
	u.Hash = hash(p, u.Salt)
	code := Token()
	u.Recovery = digest(code)
	return code
}
func Verify(u domain.User, p string) bool {
	return subtle.ConstantTimeCompare([]byte(u.Hash), []byte(hash(p, u.Salt))) == 1
}
func Recover(u domain.User, code string) bool {
	return subtle.ConstantTimeCompare([]byte(u.Recovery), []byte(digest(code))) == 1
}
