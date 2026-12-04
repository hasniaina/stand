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
    waste_rate REAL NOT NULL DEFAULT 0.0, -- ex. 0.05 pour 5 % de perte
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS stock_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    inventory_item_id INTEGER NOT NULL REFERENCES inventory_items (id) ON DELETE CASCADE,
    stock_actu INTEGER NOT NULL DEFAULT 0,
    date_creation TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS achats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date_achat TEXT NOT NULL DEFAULT (datetime('now')),
    total_couts INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS liste_achats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    achat_id INTEGER NOT NULL REFERENCES achats (id) ON DELETE CASCADE,
    inventory_item_id INTEGER NOT NULL REFERENCES inventory_items (id) ON DELETE RESTRICT,
    quantite REAL NOT NULL CHECK (quantite > 0),
    prix_ligne INTEGER NOT NULL CHECK (prix_ligne >= 0),
    date_achat TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_inventory_items_category_id ON inventory_items (category_id);

CREATE INDEX IF NOT EXISTS idx_inventory_items_active_name ON inventory_items (active, name);

CREATE INDEX IF NOT EXISTS idx_stock_history_date_order ON stock_history (date_creation DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_liste_achats_achat_id ON liste_achats (achat_id);

CREATE INDEX IF NOT EXISTS idx_liste_achats_item_id ON liste_achats (inventory_item_id);