CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
);

INSERT OR IGNORE INTO
    categories (name)
VALUES ('ingredient'),
    ('outil'),
    ('consommable');

CREATE TABLE IF NOT EXISTS stock_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    inventory_item_id INTEGER NOT NULL REFERENCES inventory_items (id) ON DELETE CASCADE,
    stock_actu INTEGER NOT NULL DEFAULT 0,
    date_creation TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS inventory_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    category_id INTEGER NOT NULL DEFAULT 1 REFERENCES categories (id) ON DELETE RESTRICT,
    unit TEXT NOT NULL, -- 'g', 'kg', 'ml', 'l', 'unite'
    waste_rate REAL NOT NULL DEFAULT 0.0, -- ex. 0.05 pour 5 % de perte
    active INTEGER NOT NULL DEFAULT 1, -- Pour dire si un produit est toujours active dans la bdd
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_inventory_items_category_id ON inventory_items (category_id);

CREATE INDEX IF NOT EXISTS idx_inventory_items_active_name ON inventory_items (active, name);

CREATE INDEX IF NOT EXISTS idx_stock_history_date_order ON stock_history (date_creation DESC, id DESC);