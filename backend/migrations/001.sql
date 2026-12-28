CREATE TABLE IF NOT EXISTS users (
 email text PRIMARY KEY,
 payload bytea NOT NULL,
 revision bigint NOT NULL DEFAULT 1
);
