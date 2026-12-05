ALTER TABLE transactions
    ADD COLUMN IF NOT EXISTS commission NUMERIC(18,2),
    ADD COLUMN IF NOT EXISTS commission_currency TEXT;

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
GRANT SELECT ON transfer_details TO authenticated;

INSERT INTO categories (user_id, name, type, icon, is_default)
SELECT NULL, defaults.name, defaults.type, defaults.icon, true
FROM (
    VALUES
        ('Comida', 'expense', 'icon-comida'),
        ('Transporte', 'expense', 'icon-transporte'),
        ('Salud', 'expense', 'icon-salud'),
        ('Entretenimiento', 'expense', 'icon-entretenimiento'),
        ('Servicios', 'expense', 'icon-servicios'),
        ('Salario', 'income', 'icon-salario'),
        ('Freelance', 'income', 'icon-freelance'),
        ('Otros', 'expense', 'icon-otros')
) AS defaults(name, type, icon)
WHERE NOT EXISTS (
    SELECT 1
    FROM categories existing
    WHERE existing.user_id IS NULL
      AND existing.name = defaults.name
);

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
  AND NOT EXISTS (
      SELECT 1
      FROM subcategories existing
      WHERE existing.category_id = categories.id
        AND existing.name = defaults.name
  );

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE subcategories ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transfers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS profiles_owner_access ON profiles;
DROP POLICY IF EXISTS profiles_owner_guard ON profiles;
CREATE POLICY profiles_owner_access ON profiles
    FOR ALL TO authenticated
    USING (id = (SELECT auth.uid()))
    WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY profiles_owner_guard ON profiles
    AS RESTRICTIVE FOR ALL TO authenticated
    USING (id = (SELECT auth.uid()))
    WITH CHECK (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS accounts_owner_access ON accounts;
DROP POLICY IF EXISTS accounts_owner_guard ON accounts;
CREATE POLICY accounts_owner_access ON accounts
    FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY accounts_owner_guard ON accounts
    AS RESTRICTIVE FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS categories_read_access ON categories;
DROP POLICY IF EXISTS categories_owner_access ON categories;
DROP POLICY IF EXISTS categories_read_guard ON categories;
DROP POLICY IF EXISTS categories_write_guard ON categories;
CREATE POLICY categories_read_access ON categories
    FOR SELECT TO authenticated
    USING (user_id IS NULL OR user_id = (SELECT auth.uid()));
CREATE POLICY categories_owner_access ON categories
    FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY categories_read_guard ON categories
    AS RESTRICTIVE FOR SELECT TO authenticated
    USING (user_id IS NULL OR user_id = (SELECT auth.uid()));
CREATE POLICY categories_write_guard ON categories
    AS RESTRICTIVE FOR INSERT TO authenticated
    WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY categories_update_guard ON categories
    AS RESTRICTIVE FOR UPDATE TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY categories_delete_guard ON categories
    AS RESTRICTIVE FOR DELETE TO authenticated
    USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS subcategories_read_access ON subcategories;
DROP POLICY IF EXISTS subcategories_owner_access ON subcategories;
DROP POLICY IF EXISTS subcategories_read_guard ON subcategories;
DROP POLICY IF EXISTS subcategories_insert_guard ON subcategories;
DROP POLICY IF EXISTS subcategories_update_guard ON subcategories;
DROP POLICY IF EXISTS subcategories_delete_guard ON subcategories;
CREATE POLICY subcategories_read_access ON subcategories
    FOR SELECT TO authenticated
    USING (EXISTS (
        SELECT 1 FROM categories
        WHERE categories.id = subcategories.category_id
          AND (categories.user_id IS NULL OR categories.user_id = (SELECT auth.uid()))
    ));
CREATE POLICY subcategories_owner_access ON subcategories
    FOR ALL TO authenticated
    USING (EXISTS (
        SELECT 1 FROM categories
        WHERE categories.id = subcategories.category_id
          AND categories.user_id = (SELECT auth.uid())
    ))
    WITH CHECK (EXISTS (
        SELECT 1 FROM categories
        WHERE categories.id = subcategories.category_id
          AND categories.user_id = (SELECT auth.uid())
    ));
CREATE POLICY subcategories_read_guard ON subcategories
    AS RESTRICTIVE FOR SELECT TO authenticated
    USING (EXISTS (
        SELECT 1 FROM categories
        WHERE categories.id = subcategories.category_id
          AND (categories.user_id IS NULL OR categories.user_id = (SELECT auth.uid()))
    ));
CREATE POLICY subcategories_insert_guard ON subcategories
    AS RESTRICTIVE FOR INSERT TO authenticated
    WITH CHECK (EXISTS (
        SELECT 1 FROM categories
        WHERE categories.id = subcategories.category_id
          AND categories.user_id = (SELECT auth.uid())
    ));
CREATE POLICY subcategories_update_guard ON subcategories
    AS RESTRICTIVE FOR UPDATE TO authenticated
    USING (EXISTS (
        SELECT 1 FROM categories
        WHERE categories.id = subcategories.category_id
          AND categories.user_id = (SELECT auth.uid())
    ))
    WITH CHECK (EXISTS (
        SELECT 1 FROM categories
        WHERE categories.id = subcategories.category_id
          AND categories.user_id = (SELECT auth.uid())
    ));
CREATE POLICY subcategories_delete_guard ON subcategories
    AS RESTRICTIVE FOR DELETE TO authenticated
    USING (EXISTS (
        SELECT 1 FROM categories
        WHERE categories.id = subcategories.category_id
          AND categories.user_id = (SELECT auth.uid())
    ));

DROP POLICY IF EXISTS transactions_owner_access ON transactions;
DROP POLICY IF EXISTS transactions_owner_guard ON transactions;
DROP POLICY IF EXISTS transactions_account_guard ON transactions;
CREATE POLICY transactions_owner_access ON transactions
    FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY transactions_owner_guard ON transactions
    AS RESTRICTIVE FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY transactions_account_guard ON transactions
    AS RESTRICTIVE FOR INSERT TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM accounts
            WHERE accounts.id = transactions.account_id
              AND accounts.user_id = (SELECT auth.uid())
        )
        AND (
            transactions.category_id IS NULL
            OR EXISTS (
                SELECT 1 FROM categories
                WHERE categories.id = transactions.category_id
                  AND (categories.user_id IS NULL OR categories.user_id = (SELECT auth.uid()))
            )
        )
    );
CREATE POLICY transactions_account_update_guard ON transactions
    AS RESTRICTIVE FOR UPDATE TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (
        user_id = (SELECT auth.uid())
        AND EXISTS (
            SELECT 1 FROM accounts
            WHERE accounts.id = transactions.account_id
              AND accounts.user_id = (SELECT auth.uid())
        )
        AND (
            transactions.category_id IS NULL
            OR EXISTS (
                SELECT 1 FROM categories
                WHERE categories.id = transactions.category_id
                  AND (categories.user_id IS NULL OR categories.user_id = (SELECT auth.uid()))
            )
        )
    );

DROP POLICY IF EXISTS transfers_owner_access ON transfers;
DROP POLICY IF EXISTS transfers_owner_guard ON transfers;
DROP POLICY IF EXISTS transfers_transactions_guard ON transfers;
CREATE POLICY transfers_owner_access ON transfers
    FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY transfers_owner_guard ON transfers
    AS RESTRICTIVE FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY transfers_transactions_guard ON transfers
    AS RESTRICTIVE FOR INSERT TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM transactions
            WHERE transactions.id = transfers.tx_origin_id
              AND transactions.user_id = (SELECT auth.uid())
        )
        AND EXISTS (
            SELECT 1 FROM transactions
            WHERE transactions.id = transfers.tx_dest_id
              AND transactions.user_id = (SELECT auth.uid())
        )
    );

CREATE OR REPLACE FUNCTION save_transaction(
    p_id UUID,
    p_user_id UUID,
    p_account_id UUID,
    p_category_id UUID,
    p_subcategory_id UUID,
    p_type TEXT,
    p_amount NUMERIC,
    p_currency TEXT,
    p_description TEXT,
    p_date DATE,
    p_commission NUMERIC,
    p_commission_currency TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
    old_transaction transactions%ROWTYPE;
    old_delta NUMERIC := 0;
    new_delta NUMERIC;
    account_row_count INTEGER;
BEGIN
    IF auth.uid() IS DISTINCT FROM p_user_id THEN
        RAISE EXCEPTION 'No puedes modificar movimientos de otro usuario';
    END IF;
    IF p_type NOT IN ('income', 'expense') OR p_amount <= 0 THEN
        RAISE EXCEPTION 'Datos de movimiento inválidos';
    END IF;

    SELECT * INTO old_transaction
    FROM transactions
    WHERE id = p_id AND user_id = p_user_id
    FOR UPDATE;

    IF FOUND THEN
        IF old_transaction.type = 'transfer' THEN
            RAISE EXCEPTION 'Usa save_transfer para modificar una transferencia';
        END IF;

        old_delta :=
            CASE WHEN old_transaction.type = 'income' THEN 1 ELSE -1 END
            * (old_transaction.amount + COALESCE(old_transaction.commission, 0));

        UPDATE accounts
        SET balance = balance - old_delta
        WHERE id = old_transaction.account_id AND user_id = p_user_id;

        UPDATE transactions
        SET account_id = p_account_id,
            category_id = p_category_id,
            subcategory_id = p_subcategory_id,
            type = p_type,
            amount = p_amount,
            currency = p_currency,
            description = p_description,
            date = p_date,
            commission = p_commission,
            commission_currency = p_commission_currency
        WHERE id = p_id AND user_id = p_user_id;
    ELSE
        INSERT INTO transactions (
            id, user_id, account_id, category_id, subcategory_id,
            type, amount, currency, description, date,
            commission, commission_currency
        )
        VALUES (
            p_id, p_user_id, p_account_id, p_category_id, p_subcategory_id,
            p_type, p_amount, p_currency, p_description, p_date,
            p_commission, p_commission_currency
        );
    END IF;

    new_delta :=
        CASE WHEN p_type = 'income' THEN 1 ELSE -1 END
        * (p_amount + COALESCE(p_commission, 0));

    UPDATE accounts
    SET balance = balance + new_delta
    WHERE id = p_account_id AND user_id = p_user_id;
    GET DIAGNOSTICS account_row_count = ROW_COUNT;
    IF account_row_count = 0 THEN
        RAISE EXCEPTION 'No se encontró la cuenta para aplicar el movimiento';
    END IF;

    RETURN p_id;
END;
$$;

CREATE OR REPLACE FUNCTION delete_transaction(
    p_id UUID,
    p_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
    old_transaction transactions%ROWTYPE;
    old_delta NUMERIC;
BEGIN
    IF auth.uid() IS DISTINCT FROM p_user_id THEN
        RAISE EXCEPTION 'No puedes eliminar movimientos de otro usuario';
    END IF;

    SELECT * INTO old_transaction
    FROM transactions
    WHERE id = p_id AND user_id = p_user_id
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'No se encontró el movimiento para eliminar';
    END IF;
    IF old_transaction.type = 'transfer' THEN
        RAISE EXCEPTION 'Usa delete_transfer para eliminar una transferencia';
    END IF;

    old_delta :=
        CASE WHEN old_transaction.type = 'income' THEN 1 ELSE -1 END
        * (old_transaction.amount + COALESCE(old_transaction.commission, 0));

    UPDATE accounts
    SET balance = balance - old_delta
    WHERE id = old_transaction.account_id AND user_id = p_user_id;
    DELETE FROM transactions WHERE id = p_id AND user_id = p_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION save_transfer(
    p_id UUID,
    p_user_id UUID,
    p_account_from_id UUID,
    p_account_to_id UUID,
    p_amount_from NUMERIC,
    p_amount_to NUMERIC,
    p_date DATE,
    p_description TEXT,
    p_commission NUMERIC,
    p_commission_currency TEXT,
    p_rate_snapshot NUMERIC,
    p_apply_balance BOOLEAN DEFAULT true
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
    transfer_row transfers%ROWTYPE;
    origin_transaction transactions%ROWTYPE;
    dest_transaction transactions%ROWTYPE;
    from_currency TEXT;
    to_currency TEXT;
    origin_id UUID;
    dest_id UUID;
BEGIN
    IF auth.uid() IS DISTINCT FROM p_user_id THEN
        RAISE EXCEPTION 'No puedes modificar transferencias de otro usuario';
    END IF;
    IF p_account_from_id = p_account_to_id
       OR p_amount_from <= 0
       OR p_amount_to <= 0 THEN
        RAISE EXCEPTION 'Datos de transferencia inválidos';
    END IF;

    PERFORM id
    FROM accounts
    WHERE user_id = p_user_id
      AND id IN (p_account_from_id, p_account_to_id)
    ORDER BY id
    FOR UPDATE;

    SELECT currency INTO from_currency
    FROM accounts
    WHERE id = p_account_from_id AND user_id = p_user_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'No se encontró la cuenta de origen';
    END IF;
    SELECT currency INTO to_currency
    FROM accounts
    WHERE id = p_account_to_id AND user_id = p_user_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'No se encontró la cuenta de destino';
    END IF;

    SELECT * INTO transfer_row
    FROM transfers
    WHERE id = p_id AND user_id = p_user_id
    FOR UPDATE;

    IF FOUND THEN
        SELECT * INTO origin_transaction
        FROM transactions
        WHERE id = transfer_row.tx_origin_id AND user_id = p_user_id
        FOR UPDATE;
        SELECT * INTO dest_transaction
        FROM transactions
        WHERE id = transfer_row.tx_dest_id AND user_id = p_user_id
        FOR UPDATE;

        IF p_apply_balance THEN
            UPDATE accounts
            SET balance = balance + origin_transaction.amount
                + COALESCE(origin_transaction.commission, 0)
            WHERE id = origin_transaction.account_id AND user_id = p_user_id;
            UPDATE accounts
            SET balance = balance - dest_transaction.amount
            WHERE id = dest_transaction.account_id AND user_id = p_user_id;
        END IF;

        UPDATE transactions
        SET account_id = p_account_from_id,
            amount = p_amount_from,
            currency = from_currency,
            description = p_description,
            date = p_date,
            commission = p_commission,
            commission_currency = p_commission_currency
        WHERE id = transfer_row.tx_origin_id AND user_id = p_user_id;

        UPDATE transactions
        SET account_id = p_account_to_id,
            amount = p_amount_to,
            currency = to_currency,
            description = p_description,
            date = p_date,
            commission = NULL,
            commission_currency = NULL
        WHERE id = transfer_row.tx_dest_id AND user_id = p_user_id;

        UPDATE transfers
        SET rate_snapshot = p_rate_snapshot,
            date = p_date
        WHERE id = p_id AND user_id = p_user_id;
    ELSE
        INSERT INTO transactions (
            user_id, account_id, category_id, subcategory_id, type,
            amount, currency, description, date, commission, commission_currency
        )
        VALUES (
            p_user_id, p_account_from_id, NULL, NULL, 'transfer',
            p_amount_from, from_currency, p_description, p_date,
            p_commission, p_commission_currency
        )
        RETURNING id INTO origin_id;

        INSERT INTO transactions (
            user_id, account_id, category_id, subcategory_id, type,
            amount, currency, description, date
        )
        VALUES (
            p_user_id, p_account_to_id, NULL, NULL, 'transfer',
            p_amount_to, to_currency, p_description, p_date
        )
        RETURNING id INTO dest_id;

        INSERT INTO transfers (
            id, user_id, tx_origin_id, tx_dest_id, rate_snapshot, date
        )
        VALUES (
            p_id, p_user_id, origin_id, dest_id, p_rate_snapshot, p_date
        );
    END IF;

    IF p_apply_balance THEN
        UPDATE accounts
        SET balance = balance - p_amount_from - COALESCE(p_commission, 0)
        WHERE id = p_account_from_id AND user_id = p_user_id;
        UPDATE accounts
        SET balance = balance + p_amount_to
        WHERE id = p_account_to_id AND user_id = p_user_id;
    END IF;

    RETURN p_id;
END;
$$;

CREATE OR REPLACE FUNCTION delete_transfer(
    p_id UUID,
    p_user_id UUID,
    p_apply_balance BOOLEAN DEFAULT true
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
    transfer_row transfers%ROWTYPE;
    origin_transaction transactions%ROWTYPE;
    dest_transaction transactions%ROWTYPE;
BEGIN
    IF auth.uid() IS DISTINCT FROM p_user_id THEN
        RAISE EXCEPTION 'No puedes eliminar transferencias de otro usuario';
    END IF;

    SELECT * INTO transfer_row
    FROM transfers
    WHERE id = p_id AND user_id = p_user_id
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'No se encontró la transferencia para eliminar';
    END IF;

    SELECT * INTO origin_transaction
    FROM transactions
    WHERE id = transfer_row.tx_origin_id AND user_id = p_user_id
    FOR UPDATE;
    SELECT * INTO dest_transaction
    FROM transactions
    WHERE id = transfer_row.tx_dest_id AND user_id = p_user_id
    FOR UPDATE;

    IF p_apply_balance THEN
        UPDATE accounts
        SET balance = balance + origin_transaction.amount
            + COALESCE(origin_transaction.commission, 0)
        WHERE id = origin_transaction.account_id AND user_id = p_user_id;
        UPDATE accounts
        SET balance = balance - dest_transaction.amount
        WHERE id = dest_transaction.account_id AND user_id = p_user_id;
    END IF;

    DELETE FROM transfers WHERE id = p_id AND user_id = p_user_id;
    DELETE FROM transactions
    WHERE id IN (transfer_row.tx_origin_id, transfer_row.tx_dest_id)
      AND user_id = p_user_id;
END;
$$;

REVOKE ALL ON FUNCTION save_transaction(UUID, UUID, UUID, UUID, UUID, TEXT, NUMERIC, TEXT, TEXT, DATE, NUMERIC, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION delete_transaction(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION save_transfer(UUID, UUID, UUID, UUID, NUMERIC, NUMERIC, DATE, TEXT, NUMERIC, TEXT, NUMERIC, BOOLEAN) FROM PUBLIC;
REVOKE ALL ON FUNCTION delete_transfer(UUID, UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION save_transaction(UUID, UUID, UUID, UUID, UUID, TEXT, NUMERIC, TEXT, TEXT, DATE, NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION delete_transaction(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION save_transfer(UUID, UUID, UUID, UUID, NUMERIC, NUMERIC, DATE, TEXT, NUMERIC, TEXT, NUMERIC, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION delete_transfer(UUID, UUID, BOOLEAN) TO authenticated;
