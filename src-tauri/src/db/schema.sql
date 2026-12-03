CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
);

INSERT OR IGNORE INTO
    categories (name)
VALUES ('ingredient'),
    ('outil'),
    ('consommable');

CREATE TABLE IF NOT EXISTS inventory_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    category_id INTEGER NOT NULL DEFAULT 1 REFERENCES categories (id) ON DELETE RESTRICT,
    unit TEXT NOT NULL, -- 'g', 'kg', 'ml', 'l', 'unite'
    unit_cost_cents INTEGER NOT NULL DEFAULT 0,
    stock_qty REAL NOT NULL DEFAULT 0.0,
    min_stock_qty REAL NOT NULL DEFAULT 0.0, -- seuil d'alerte stock bas
    waste_rate REAL NOT NULL DEFAULT 0.0, -- ex. 0.05 pour 5 % de perte
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_inventory_items_category_id ON inventory_items (category_id);