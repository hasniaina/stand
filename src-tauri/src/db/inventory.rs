use crate::db::DbState;
use rusqlite::params;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct Category {
    pub id: i64,
    pub name: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct InventoryItem {
    pub id: i64,
    pub name: String,
    pub category_id: i64,
    pub category_name: String,
    pub unit: String,
    pub stock_actu: i64,
    pub waste_rate: f64,
    pub active: i64,
    pub created_at: String,
}

#[derive(Debug, Deserialize)]
pub struct NewInventoryItem {
    pub name: String,
    pub category_id: i64,
    pub unit: String,
    pub stock_actu: i64,
    pub waste_rate: f64,
}

#[derive(Debug, Serialize)]
pub struct StockHistoryEntry {
    pub id: i64,
    pub item_name: String,
    pub stock_actu: i64,
    pub date_creation: String,
}

#[derive(Debug, Serialize)]
pub struct ListResponse<T> {
    pub items: Vec<T>,
    pub total: i64,
}

fn escape_like_pattern(value: &str) -> String {
    let escaped = value
        .replace('\\', "\\\\")
        .replace('%', "\\%")
        .replace('_', "\\_");
    format!("%{escaped}%")
}

fn pagination_values(limit: i64, offset: i64) -> (i64, i64) {
    (limit.clamp(1, 100), offset.max(0))
}

pub fn list_categories(state: &DbState) -> Result<Vec<Category>, String> {
    let conn = state
        .0
        .lock()
        .map_err(|_| "Verrouillage du mutex SQLite impossible".to_string())?;

    let mut stmt = conn
        .prepare("SELECT id, name FROM categories ORDER BY name ASC")
        .map_err(|e| format!("Préparation requête catégories échouée : {e}"))?;

    let rows = stmt
        .query_map([], |row| {
            Ok(Category {
                id: row.get(0)?,
                name: row.get(1)?,
            })
        })
        .map_err(|e| format!("Lecture catégories échouée : {e}"))?;

    let mut categories = Vec::new();
    for row in rows {
        categories.push(row.map_err(|e| format!("Lecture ligne catégorie échouée : {e}"))?);
    }

    Ok(categories)
}

pub fn insert_inventory_item(state: &DbState, item: NewInventoryItem) -> Result<i64, String> {
    let mut conn = state
        .0
        .lock()
        .map_err(|_| "Verrouillage du mutex SQLite impossible".to_string())?;

    let tx = conn
        .transaction()
        .map_err(|e| format!("Échec de démarrage de l'ajout de l'article : {e}"))?;

    tx.execute(
        "INSERT INTO inventory_items (
            name, category_id, unit, waste_rate, active
        ) VALUES (?1, ?2, ?3, ?4, 1)",
        params![
            item.name.trim(),
            item.category_id,
            item.unit.trim(),
            item.waste_rate,
        ],
    )
    .map_err(|e| format!("Échec d'insertion de l'article : {e}"))?;

    let item_id = tx.last_insert_rowid();
    tx.execute(
        "INSERT INTO stock_history (inventory_item_id, stock_actu)
         VALUES (?1, ?2)",
        params![item_id, item.stock_actu],
    )
    .map_err(|e| format!("Échec d'enregistrement du stock initial : {e}"))?;

    tx.commit()
        .map_err(|e| format!("Échec de validation de l'ajout de l'article : {e}"))?;

    Ok(item_id)
}

pub fn list_inventory_items(
    state: &DbState,
    search: &str,
    limit: i64,
    offset: i64,
) -> Result<ListResponse<InventoryItem>, String> {
    let pattern = escape_like_pattern(search.trim());
    let (limit, offset) = pagination_values(limit, offset);
    let conn = state
        .0
        .lock()
        .map_err(|_| "Verrouillage du mutex SQLite impossible".to_string())?;

    let total = conn
        .query_row(
            "SELECT COUNT(*)
             FROM inventory_items i
             INNER JOIN categories c ON c.id = i.category_id
             WHERE i.active = 1
               AND (i.name LIKE ?1 ESCAPE '\\' OR c.name LIKE ?1 ESCAPE '\\')",
            [&pattern],
            |row| row.get(0),
        )
        .map_err(|e| format!("Comptage des articles échoué : {e}"))?;

    let mut stmt = conn
        .prepare(
            "SELECT
                i.id, i.name, i.category_id, c.name,
                i.unit,
                COALESCE((
                    SELECT h.stock_actu
                    FROM stock_history h
                    WHERE h.inventory_item_id = i.id
                    ORDER BY h.id DESC
                    LIMIT 1
                ), 0),
                i.waste_rate, i.active, i.created_at
             FROM inventory_items i
             INNER JOIN categories c ON c.id = i.category_id
             WHERE i.active = 1
               AND (i.name LIKE ?1 ESCAPE '\\' OR c.name LIKE ?1 ESCAPE '\\')
             ORDER BY i.name ASC
             LIMIT ?2 OFFSET ?3",
        )
        .map_err(|e| format!("Préparation requête articles échouée : {e}"))?;

    let rows = stmt
        .query_map(params![pattern, limit, offset], |row| {
            Ok(InventoryItem {
                id: row.get(0)?,
                name: row.get(1)?,
                category_id: row.get(2)?,
                category_name: row.get(3)?,
                unit: row.get(4)?,
                stock_actu: row.get(5)?,
                waste_rate: row.get(6)?,
                active: row.get(7)?,
                created_at: row.get(8)?,
            })
        })
        .map_err(|e| format!("Lecture articles échouée : {e}"))?;

    let mut items = Vec::new();
    for row in rows {
        items.push(row.map_err(|e| format!("Lecture ligne article échouée : {e}"))?);
    }

    Ok(ListResponse { items, total })
}

pub fn list_stock_history(
    state: &DbState,
    search: &str,
    limit: i64,
    offset: i64,
) -> Result<ListResponse<StockHistoryEntry>, String> {
    let pattern = escape_like_pattern(search.trim());
    let (limit, offset) = pagination_values(limit, offset);
    let conn = state
        .0
        .lock()
        .map_err(|_| "Verrouillage du mutex SQLite impossible".to_string())?;

    let total = conn
        .query_row(
            "SELECT COUNT(*)
             FROM stock_history h
             INNER JOIN inventory_items i ON i.id = h.inventory_item_id
             WHERE i.name LIKE ?1 ESCAPE '\\'",
            [&pattern],
            |row| row.get(0),
        )
        .map_err(|e| format!("Comptage de l'historique échoué : {e}"))?;

    let mut stmt = conn
        .prepare(
            "SELECT h.id, i.name, h.stock_actu, h.date_creation
             FROM stock_history h
             INNER JOIN inventory_items i ON i.id = h.inventory_item_id
             WHERE i.name LIKE ?1 ESCAPE '\\'
             ORDER BY h.date_creation DESC, h.id DESC
             LIMIT ?2 OFFSET ?3",
        )
        .map_err(|e| format!("Préparation de l'historique échouée : {e}"))?;

    let rows = stmt
        .query_map(params![pattern, limit, offset], |row| {
            Ok(StockHistoryEntry {
                id: row.get(0)?,
                item_name: row.get(1)?,
                stock_actu: row.get(2)?,
                date_creation: row.get(3)?,
            })
        })
        .map_err(|e| format!("Lecture de l'historique échouée : {e}"))?;

    let mut history = Vec::new();
    for row in rows {
        history.push(row.map_err(|e| format!("Lecture d'une entrée d'historique échouée : {e}"))?);
    }

    Ok(ListResponse {
        items: history,
        total,
    })
}

pub fn archive_inventory_item(state: &DbState, id: i64) -> Result<(), String> {
    let conn = state
        .0
        .lock()
        .map_err(|_| "Verrouillage du mutex SQLite impossible".to_string())?;
    let affected = conn
        .execute(
            "UPDATE inventory_items SET active = 0 WHERE id = ?1 AND active = 1",
            params![id],
        )
        .map_err(|e| format!("Échec de l'archivage de l'article : {e}"))?;

    if affected == 0 {
        return Err("Article introuvable ou déjà archivé.".to_string());
    }

    Ok(())
}
