use crate::db::DbState;
use crate::db::inventory::{
    Category, InventoryItem, ListResponse, NewInventoryItem, StockHistoryEntry,
    archive_inventory_item as archive_item, insert_inventory_item, list_categories,
    list_inventory_items, list_stock_history,
};
use tauri::State;

#[tauri::command]
pub fn get_categories(state: State<DbState>) -> Result<Vec<Category>, String> {
    list_categories(&state)
}

#[tauri::command]
pub fn add_inventory_item(state: State<DbState>, item: NewInventoryItem) -> Result<i64, String> {
    insert_inventory_item(&state, item)
}

#[tauri::command]
pub fn archive_inventory_item(state: State<DbState>, id: i64) -> Result<(), String> {
    archive_item(&state, id)
}

#[tauri::command]
pub fn get_inventory_items(
    state: State<DbState>,
    search: Option<String>,
    limit: Option<i64>,
    offset: Option<i64>,
) -> Result<ListResponse<InventoryItem>, String> {
    list_inventory_items(
        &state,
        search.as_deref().unwrap_or(""),
        limit.unwrap_or(50),
        offset.unwrap_or(0),
    )
}

#[tauri::command]
pub fn get_stock_history(
    state: State<DbState>,
    search: Option<String>,
    limit: Option<i64>,
    offset: Option<i64>,
) -> Result<ListResponse<StockHistoryEntry>, String> {
    list_stock_history(
        &state,
        search.as_deref().unwrap_or(""),
        limit.unwrap_or(50),
        offset.unwrap_or(0),
    )
}
