BEGIN;

ALTER TABLE public.accounts
    DROP CONSTRAINT IF EXISTS accounts_currency_check;
ALTER TABLE public.transactions
    DROP CONSTRAINT IF EXISTS transactions_currency_check,
    DROP CONSTRAINT IF EXISTS transactions_commission_currency_check;
ALTER TABLE public.exchange_rates
    DROP CONSTRAINT IF EXISTS exchange_rates_currency_check;

UPDATE public.accounts
SET currency = 'P2P'
WHERE currency = 'USDT';

UPDATE public.transactions
SET currency = 'P2P'
WHERE currency = 'USDT';

UPDATE public.transactions
SET commission_currency = 'P2P'
WHERE commission_currency = 'USDT';

UPDATE public.exchange_rates
SET currency = 'P2P'
WHERE currency = 'USDT';

ALTER TABLE public.accounts
    ADD CONSTRAINT accounts_currency_check
    CHECK (currency IN ('VES', 'USD', 'EUR', 'P2P'));
ALTER TABLE public.transactions
    ADD CONSTRAINT transactions_currency_check
    CHECK (currency IN ('VES', 'USD', 'EUR', 'P2P')),
    ADD CONSTRAINT transactions_commission_currency_check
    CHECK (
        commission_currency IS NULL OR
        commission_currency IN ('VES', 'USD', 'EUR', 'P2P')
    );
ALTER TABLE public.exchange_rates
    ADD CONSTRAINT exchange_rates_currency_check
    CHECK (currency IN ('USD', 'EUR', 'P2P'));

COMMIT;
