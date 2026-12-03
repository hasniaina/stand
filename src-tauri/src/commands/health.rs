use crate::db::{DbState, check_connection};
use tauri::State;

#[tauri::command]
pub fn ping_db(state: State<DbState>) -> Result<String, String> {
    check_connection(&state)
}
