ALTER TABLE categories
    ADD COLUMN IF NOT EXISTS base_category_id UUID REFERENCES categories(id) ON DELETE RESTRICT,
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

CREATE UNIQUE INDEX IF NOT EXISTS uq_category_user_base
    ON categories(user_id, base_category_id)
    WHERE user_id IS NOT NULL AND base_category_id IS NOT NULL;
