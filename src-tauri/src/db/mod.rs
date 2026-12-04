pub mod achats;
pub mod inventory;

use rusqlite::Connection;
use std::fs;
use std::sync::Mutex;
use tauri::{AppHandle, Manager};

pub struct DbState(pub Mutex<Connection>);

const SCHEMA_SQL: &str = include_str!("schema.sql");

pub fn init_db(app: &AppHandle) -> Result<DbState, String> {
    let app_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Impossible de résoudre app_data_dir : {e}"))?;

    fs::create_dir_all(&app_dir)
        .map_err(|e| format!("Impossible de créer le dossier de données : {e}"))?;

    let db_path = app_dir.join("compta.db");
    let mut conn =
        Connection::open(&db_path).map_err(|e| format!("Échec d'ouverture de SQLite : {e}"))?;

    conn.execute_batch(
        "PRAGMA foreign_keys = ON;
         PRAGMA journal_mode = WAL;",
    )
    .map_err(|e| format!("Échec des PRAGMA SQLite : {e}"))?;

    run_migrations(&mut conn)?;

    Ok(DbState(Mutex::new(conn)))
}

fn run_migrations(conn: &mut Connection) -> Result<(), String> {
    conn.execute_batch(SCHEMA_SQL)
        .map_err(|e| format!("Échec de création des tables SQL : {e}"))?;

    if !table_has_column(conn, "stock_history", "inventory_item_id")? {
        let tx = conn
            .transaction()
            .map_err(|e| format!("Échec de démarrage de la migration du stock : {e}"))?;

        tx.execute_batch(
            "ALTER TABLE stock_history RENAME TO stock_history_legacy;
             CREATE TABLE stock_history (
                 id INTEGER PRIMARY KEY AUTOINCREMENT,
                 inventory_item_id INTEGER REFERENCES inventory_items (id) ON DELETE CASCADE,
                 stock_actu INTEGER NOT NULL DEFAULT 0,
                 date_creation TEXT NOT NULL DEFAULT (datetime('now'))
             );",
        )
        .map_err(|e| format!("Échec de migration de l'historique du stock : {e}"))?;

        tx.execute(
            "INSERT INTO stock_history (id, stock_actu, date_creation)
             SELECT id, stock_actu, COALESCE(date_creation, datetime('now'))
             FROM stock_history_legacy",
            [],
        )
        .map_err(|e| format!("Échec de conservation de l'ancien historique : {e}"))?;
        tx.execute_batch("DROP TABLE stock_history_legacy;")
            .map_err(|e| format!("Échec de nettoyage de l'ancien historique : {e}"))?;
        tx.commit()
            .map_err(|e| format!("Échec de validation de la migration du stock : {e}"))?;
    }

    conn.execute_batch(
        "CREATE INDEX IF NOT EXISTS idx_stock_history_item_id
         ON stock_history (inventory_item_id, id DESC);",
    )
    .map_err(|e| format!("Échec de création de l'index de l'historique : {e}"))?;

    if table_has_column(conn, "inventory_items", "stock_qty")? {
        conn.execute(
            "INSERT INTO stock_history (inventory_item_id, stock_actu)
             SELECT i.id, CAST(i.stock_qty AS INTEGER)
             FROM inventory_items i
             WHERE NOT EXISTS (
                 SELECT 1
                 FROM stock_history h
                 WHERE h.inventory_item_id = i.id
             )",
            [],
        )
        .map_err(|e| format!("Échec de migration des quantités en stock : {e}"))?;
    }

    Ok(())
}

fn table_has_column(conn: &Connection, table: &str, column: &str) -> Result<bool, String> {
    let mut stmt = conn
        .prepare(&format!("PRAGMA table_info({table})"))
        .map_err(|e| format!("Lecture de la structure de {table} échouée : {e}"))?;
    let columns = stmt
        .query_map([], |row| row.get::<_, String>(1))
        .map_err(|e| format!("Lecture des colonnes de {table} échouée : {e}"))?;

    for column_name in columns {
        if column_name.map_err(|e| format!("Lecture d'une colonne de {table} échouée : {e}"))?
            == column
        {
            return Ok(true);
        }
    }

    Ok(false)
}

pub fn check_connection(state: &DbState) -> Result<String, String> {
    let conn = state
        .0
        .lock()
        .map_err(|_| "Verrouillage du mutex SQLite impossible".to_string())?;

    let version: String = conn
        .query_row("SELECT sqlite_version()", [], |row| row.get(0))
        .map_err(|e| format!("Requête de test échouée : {e}"))?;

    let tables_count: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
            [],
            |row| row.get(0),
        )
        .map_err(|e| format!("Comptage des tables impossible : {e}"))?;

    Ok(format!(
        "Connexion SQLite OK (v{version}) — {tables_count} table(s)"
    ))
}
