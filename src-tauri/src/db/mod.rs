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
    Ok(())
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
