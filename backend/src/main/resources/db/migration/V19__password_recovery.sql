ALTER TABLE users ADD COLUMN reset_hash varchar(64) UNIQUE,
    ADD COLUMN reset_until timestamptz,
    ADD COLUMN reset_email varchar(254),
    ADD COLUMN session_version bigint NOT NULL DEFAULT 0;
