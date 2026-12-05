CREATE OR REPLACE FUNCTION public.check_transfer_rate_snapshot()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    origin_currency TEXT;
    dest_currency   TEXT;
BEGIN
    SELECT currency INTO origin_currency
    FROM public.transactions
    WHERE id = NEW.tx_origin_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'No se encontró el movimiento de origen de la transferencia';
    END IF;

    SELECT currency INTO dest_currency
    FROM public.transactions
    WHERE id = NEW.tx_dest_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'No se encontró el movimiento de destino de la transferencia';
    END IF;

    IF origin_currency IS DISTINCT FROM dest_currency
       AND NEW.rate_snapshot IS NULL THEN
        RAISE EXCEPTION
            'rate_snapshot es obligatorio cuando las monedas de origen y destino difieren (% -> %)',
            origin_currency, dest_currency;
    END IF;

    RETURN NEW;
END;
$$;

ALTER FUNCTION public.check_transfer_rate_snapshot() OWNER TO postgres;
