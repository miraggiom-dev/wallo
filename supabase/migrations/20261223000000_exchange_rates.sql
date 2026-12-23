CREATE TABLE exchange_rates (
    currency        TEXT PRIMARY KEY CHECK (currency IN ('USD', 'EUR', 'P2P')),
    ves_per_unit    NUMERIC(18,6) NOT NULL CHECK (ves_per_unit > 0),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE exchange_rates ENABLE ROW LEVEL SECURITY;

CREATE POLICY exchange_rates_authenticated_read
    ON exchange_rates
    FOR SELECT TO authenticated
    USING (true);

REVOKE ALL ON TABLE exchange_rates FROM PUBLIC, anon, authenticated;
GRANT SELECT ON exchange_rates TO authenticated;

CREATE OR REPLACE FUNCTION set_exchange_rate_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_exchange_rates_updated_at
    BEFORE UPDATE ON exchange_rates
    FOR EACH ROW EXECUTE FUNCTION set_exchange_rate_updated_at();
