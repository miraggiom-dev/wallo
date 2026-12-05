CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE accounts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    name            TEXT NOT NULL,
    currency        TEXT NOT NULL CHECK (currency IN ('VES','USD','EUR','USDT')),
    balance         NUMERIC(18,2) NOT NULL DEFAULT 0,
    color           TEXT,
    scope           TEXT DEFAULT NULL CHECK (scope IN ('nacional','internacional')),
    is_active       BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT chk_scope_only_usd CHECK (scope IS NULL OR currency = 'USD'),
    CONSTRAINT uq_account_user_name UNIQUE (user_id, name)
);

CREATE INDEX idx_accounts_user ON accounts(user_id);
