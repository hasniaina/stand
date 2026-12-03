use crate::db::DbState;
use crate::db::inventory::{
    Category, InventoryItem, NewInventoryItem, insert_inventory_item, list_categories,
    list_inventory_items,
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
pub fn get_inventory_items(state: State<DbState>) -> Result<Vec<InventoryItem>, String> {
    list_inventory_items(&state)
}
