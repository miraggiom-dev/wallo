CREATE TABLE profiles (
    id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE categories (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES auth.users(id) ON DELETE RESTRICT,
    name            TEXT NOT NULL,
    type            TEXT NOT NULL CHECK (type IN ('income','expense')),
    icon            TEXT,
    is_default      BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_category_user_name
    ON categories(user_id, name) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX uq_category_global_name
    ON categories(name) WHERE user_id IS NULL;
CREATE INDEX idx_categories_user ON categories(user_id);

CREATE TABLE subcategories (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id     UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_subcategory_category_name UNIQUE (category_id, name),
    CONSTRAINT uq_subcategories_catid_id UNIQUE (category_id, id)
);

CREATE INDEX idx_subcategories_category ON subcategories(category_id);

CREATE TABLE transactions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    account_id          UUID NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
    category_id         UUID REFERENCES categories(id) ON DELETE RESTRICT,
    subcategory_id      UUID,
    type                TEXT NOT NULL CHECK (type IN ('income','expense','transfer')),
    amount              NUMERIC(18,2) NOT NULL CHECK (amount > 0),
    currency            TEXT NOT NULL CHECK (currency IN ('VES','USD','EUR','USDT')),
    description         TEXT,
    date                DATE NOT NULL,
    commission          NUMERIC(18,2) CHECK (commission IS NULL OR commission >= 0),
    commission_currency TEXT CHECK (
        commission_currency IS NULL OR
        commission_currency IN ('VES','USD','EUR','USDT')
    ),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT fk_transaction_subcategory
        FOREIGN KEY (category_id, subcategory_id)
        REFERENCES subcategories(category_id, id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_category_required_by_type
        CHECK (
            (type = 'transfer' AND category_id IS NULL AND subcategory_id IS NULL)
            OR
            (type IN ('income','expense') AND category_id IS NOT NULL)
        ),
    CONSTRAINT chk_commission_fields
        CHECK (
            (commission IS NULL AND commission_currency IS NULL)
            OR
            (commission IS NOT NULL AND commission_currency IS NOT NULL)
        )
);

CREATE INDEX idx_transactions_user_date ON transactions(user_id, date DESC);
CREATE INDEX idx_transactions_account ON transactions(account_id);
CREATE INDEX idx_transactions_category ON transactions(category_id);

CREATE TABLE transfers (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    tx_origin_id    UUID NOT NULL UNIQUE REFERENCES transactions(id) ON DELETE RESTRICT,
    tx_dest_id      UUID NOT NULL UNIQUE REFERENCES transactions(id) ON DELETE RESTRICT,
    rate_snapshot   NUMERIC(18,6) CHECK (rate_snapshot IS NULL OR rate_snapshot > 0),
    date            DATE NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT chk_transfer_tx_different CHECK (tx_origin_id <> tx_dest_id)
);

CREATE INDEX idx_transfers_user ON transfers(user_id);

CREATE OR REPLACE VIEW transfer_details
WITH (security_invoker = true)
AS
SELECT
    t.id,
    t.user_id,
    origin.account_id AS account_from_id,
    dest.account_id AS account_to_id,
    origin.amount AS amount_from,
    origin.currency AS currency_from,
    dest.amount AS amount_to,
    dest.currency AS currency_to,
    t.rate_snapshot,
    t.date,
    t.created_at,
    origin.description,
    origin.commission,
    origin.commission_currency,
    origin.id AS origin_transaction_id,
    dest.id AS destination_transaction_id
FROM transfers t
JOIN transactions origin ON origin.id = t.tx_origin_id
JOIN transactions dest ON dest.id = t.tx_dest_id;

CREATE OR REPLACE FUNCTION check_transfer_rate_snapshot()
RETURNS TRIGGER AS $$
DECLARE
    origin_currency TEXT;
    dest_currency   TEXT;
BEGIN
    SELECT currency INTO origin_currency
    FROM transactions
    WHERE id = NEW.tx_origin_id;
    SELECT currency INTO dest_currency
    FROM transactions
    WHERE id = NEW.tx_dest_id;

    IF origin_currency IS DISTINCT FROM dest_currency
       AND NEW.rate_snapshot IS NULL THEN
        RAISE EXCEPTION
            'rate_snapshot es obligatorio cuando las monedas de origen y destino difieren (% -> %)',
            origin_currency, dest_currency;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_transfers_check_rate
    BEFORE INSERT OR UPDATE ON transfers
    FOR EACH ROW EXECUTE FUNCTION check_transfer_rate_snapshot();

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_accounts_updated_at
    BEFORE UPDATE ON accounts
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_categories_updated_at
    BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_subcategories_updated_at
    BEFORE UPDATE ON subcategories
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_transactions_updated_at
    BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

INSERT INTO categories (user_id, name, type, icon, is_default)
VALUES
    (NULL, 'Comida', 'expense', 'icon-comida', true),
    (NULL, 'Transporte', 'expense', 'icon-transporte', true),
    (NULL, 'Salud', 'expense', 'icon-salud', true),
    (NULL, 'Entretenimiento', 'expense', 'icon-entretenimiento', true),
    (NULL, 'Servicios', 'expense', 'icon-servicios', true),
    (NULL, 'Salario', 'income', 'icon-salario', true),
    (NULL, 'Freelance', 'income', 'icon-freelance', true),
    (NULL, 'Otros', 'expense', 'icon-otros', true)
ON CONFLICT (name) WHERE user_id IS NULL DO UPDATE
SET type = EXCLUDED.type,
    icon = EXCLUDED.icon,
    is_default = EXCLUDED.is_default;

INSERT INTO subcategories (category_id, name)
SELECT categories.id, defaults.name
FROM (
    VALUES
        ('Comida', 'Restaurante'),
        ('Comida', 'Supermercado'),
        ('Comida', 'Delivery'),
        ('Transporte', 'Gasolina'),
        ('Transporte', 'Taxi/Uber'),
        ('Transporte', 'Transporte público'),
        ('Salud', 'Farmacia'),
        ('Salud', 'Médico'),
        ('Salud', 'Gimnasio'),
        ('Entretenimiento', 'Streaming'),
        ('Entretenimiento', 'Salidas'),
        ('Entretenimiento', 'Videojuegos'),
        ('Servicios', 'Internet'),
        ('Servicios', 'Electricidad'),
        ('Servicios', 'Agua'),
        ('Salario', 'Quincenal'),
        ('Salario', 'Mensual'),
        ('Salario', 'Bono'),
        ('Freelance', 'Diseño'),
        ('Freelance', 'Desarrollo'),
        ('Freelance', 'Consultoría')
) AS defaults(category_name, name)
JOIN categories ON categories.name = defaults.category_name
WHERE categories.user_id IS NULL
ON CONFLICT (category_id, name) DO NOTHING;
