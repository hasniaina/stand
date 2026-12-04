use crate::db::DbState;
use crate::db::achats::{NouvelleLigneAchat, creer_achat};
use tauri::State;

#[tauri::command]
pub fn create_purchase(
    state: State<DbState>,
    lines: Vec<NouvelleLigneAchat>,
) -> Result<i64, String> {
    creer_achat(&state, &lines)
}
