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
    pub unit_cost_cents: i64,
    pub stock_qty: f64,
    pub min_stock_qty: f64,
    pub waste_rate: f64,
    pub active: i64,
    pub created_at: String,
}

#[derive(Debug, Deserialize)]
pub struct NewInventoryItem {
    pub name: String,
    pub category_id: i64,
    pub unit: String,
    pub unit_cost_cents: i64,
    pub stock_qty: f64,
    pub min_stock_qty: f64,
    pub waste_rate: f64,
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
    let conn = state
        .0
        .lock()
        .map_err(|_| "Verrouillage du mutex SQLite impossible".to_string())?;

    conn.execute(
        "INSERT INTO inventory_items (
            name, category_id, unit, unit_cost_cents,
            stock_qty, min_stock_qty, waste_rate, active
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 1)",
        params![
            item.name.trim(),
            item.category_id,
            item.unit.trim(),
            item.unit_cost_cents,
            item.stock_qty,
            item.min_stock_qty,
            item.waste_rate,
        ],
    )
    .map_err(|e| format!("Échec d'insertion de l'article : {e}"))?;

    Ok(conn.last_insert_rowid())
}

pub fn list_inventory_items(state: &DbState) -> Result<Vec<InventoryItem>, String> {
    let conn = state
        .0
        .lock()
        .map_err(|_| "Verrouillage du mutex SQLite impossible".to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT
                i.id, i.name, i.category_id, c.name,
                i.unit, i.unit_cost_cents, i.stock_qty,
                i.min_stock_qty, i.waste_rate, i.active, i.created_at
             FROM inventory_items i
             INNER JOIN categories c ON c.id = i.category_id
             WHERE i.active = 1
             ORDER BY i.name ASC",
        )
        .map_err(|e| format!("Préparation requête articles échouée : {e}"))?;

    let rows = stmt
        .query_map([], |row| {
            Ok(InventoryItem {
                id: row.get(0)?,
                name: row.get(1)?,
                category_id: row.get(2)?,
                category_name: row.get(3)?,
                unit: row.get(4)?,
                unit_cost_cents: row.get(5)?,
                stock_qty: row.get(6)?,
                min_stock_qty: row.get(7)?,
                waste_rate: row.get(8)?,
                active: row.get(9)?,
                created_at: row.get(10)?,
            })
        })
        .map_err(|e| format!("Lecture articles échouée : {e}"))?;

    let mut items = Vec::new();
    for row in rows {
        items.push(row.map_err(|e| format!("Lecture ligne article échouée : {e}"))?);
    }

    Ok(items)
}
