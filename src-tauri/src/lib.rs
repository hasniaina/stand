mod commands;
mod db;

use commands::achats::create_purchase;
use commands::health::ping_db;
use commands::inventory::{
    add_inventory_item, archive_inventory_item, get_categories, get_inventory_items,
    get_stock_history,
};
use db::init_db;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let db_state = init_db(app.handle()).map_err(|e| std::io::Error::other(e))?;
            app.manage(db_state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            ping_db,
            add_inventory_item,
            get_categories,
            get_inventory_items,
            get_stock_history,
            archive_inventory_item,
            create_purchase
        ])
        .run(tauri::generate_context!())
        .expect("Erreur au démarrage de l'application Tauri");
}
