-- name: Load :one
SELECT * FROM users WHERE email=$1;
-- name: Create :execrows
INSERT INTO users(email,payload) VALUES ($1,$2) ON CONFLICT DO NOTHING;
-- name: Update :execrows
UPDATE users SET payload=$2, revision=revision+1 WHERE email=$1 AND revision=$3;
