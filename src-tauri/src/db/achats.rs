use crate::db::DbState;
use rusqlite::params;
use serde::Deserialize;

#[derive(Debug, Deserialize)]
pub struct NouvelleLigneAchat {
    pub inventory_item_id: i64,
    pub quantite: i64,
    pub prix_ligne: i64,
}

pub fn creer_achat(state: &DbState, lignes: &[NouvelleLigneAchat]) -> Result<i64, String> {
    if lignes.is_empty() {
        return Err("Un achat doit contenir au moins une ligne.".to_string());
    }

    let mut total_couts: i64 = 0;

    for ligne in lignes {
        if ligne.quantite <= 0 {
            return Err("La quantité doit être supérieure à 0.".to_string());
        }
        if ligne.prix_ligne < 0 {
            return Err("Le prix d'une ligne ne peut pas être négatif.".to_string());
        }
        total_couts = total_couts
            .checked_add(ligne.prix_ligne)
            .ok_or_else(|| "Dépassement de capacité sur le total de l'achat.".to_string())?;
    }

    let mut conn = state
        .0
        .lock()
        .map_err(|_| "Verrouillage du mutex SQLite impossible.".to_string())?;

    let tx = conn
        .transaction()
        .map_err(|e| format!("Ouverture de transaction impossible : {e}"))?;

    tx.execute(
        "INSERT INTO achats(total_couts) VALUES(?1)",
        params![total_couts],
    )
    .map_err(|e| format!("Création de l'achat impossible : {e}"))?;

    let achat_id = tx.last_insert_rowid();

    for ligne in lignes {
        let current_stock: i64 = tx
            .query_row(
                "SELECT COALESCE((
                    SELECT stock_actu
                    FROM stock_history
                    WHERE inventory_item_id = ?1
                    ORDER BY id DESC
                    LIMIT 1
                ), 0)
                 FROM inventory_items
                 WHERE id = ?1 AND active = 1",
                params![ligne.inventory_item_id],
                |row| row.get(0),
            )
            .map_err(|e| format!("Article indisponible pour l'achat : {e}"))?;
        let updated_stock = current_stock
            .checked_add(ligne.quantite)
            .ok_or_else(|| "Dépassement de capacité sur le stock.".to_string())?;

        tx.execute(
            "INSERT INTO liste_achats(achat_id, inventory_item_id, quantite, prix_ligne)
             VALUES(?1, ?2, ?3, ?4)",
            params![
                achat_id,
                ligne.inventory_item_id,
                ligne.quantite,
                ligne.prix_ligne
            ],
        )
        .map_err(|e| format!("Insertion de ligne impossible : {e}"))?;

        tx.execute(
            "INSERT INTO stock_history (inventory_item_id, stock_actu)
             VALUES (?1, ?2)",
            params![ligne.inventory_item_id, updated_stock],
        )
        .map_err(|e| format!("Mise à jour du stock impossible : {e}"))?;
    }

    tx.commit()
        .map_err(|e| format!("Validation de la transaction impossible : {e}"))?;

    Ok(achat_id)
}

//  partie test

#[cfg(test)]
mod tests {
    use super::*;
    use rusqlite::Connection;
    use std::sync::Mutex;

    fn test_state() -> DbState {
        let conn = Connection::open_in_memory().expect("ouvrir SQLite en mémoire");
        conn.execute_batch(
            "PRAGMA foreign_keys = ON;
             CREATE TABLE inventory_items (
                 id INTEGER PRIMARY KEY,
                 name TEXT NOT NULL,
                 active INTEGER NOT NULL
             );
             CREATE TABLE stock_history (
                 id INTEGER PRIMARY KEY AUTOINCREMENT,
                 inventory_item_id INTEGER NOT NULL,
                 stock_actu INTEGER NOT NULL
             );
             CREATE TABLE achats (
                 id INTEGER PRIMARY KEY AUTOINCREMENT,
                 total_couts INTEGER NOT NULL
             );
             CREATE TABLE liste_achats (
                 id INTEGER PRIMARY KEY AUTOINCREMENT,
                 achat_id INTEGER NOT NULL,
                 inventory_item_id INTEGER NOT NULL,
                 quantite REAL NOT NULL,
                 prix_ligne INTEGER NOT NULL
             );
             INSERT INTO inventory_items VALUES (1, 'Riz', 1);
             INSERT INTO stock_history (inventory_item_id, stock_actu) VALUES (1, 8);",
        )
        .expect("créer le schéma SQLite de test");

        DbState(Mutex::new(conn))
    }

    #[test]
    fn purchase_saves_lines_and_increases_stock() {
        let state = test_state();
        let lines = [NouvelleLigneAchat {
            inventory_item_id: 1,
            quantite: 5,
            prix_ligne: 12000,
        }];

        let purchase_id = creer_achat(&state, &lines).expect("enregistrer l'achat");
        let conn = state.0.lock().expect("verrouiller SQLite");
        let total: i64 = conn
            .query_row(
                "SELECT total_couts FROM achats WHERE id = ?1",
                params![purchase_id],
                |row| row.get(0),
            )
            .expect("lire le total");
        let stock: i64 = conn
            .query_row(
                "SELECT stock_actu FROM stock_history ORDER BY id DESC LIMIT 1",
                [],
                |row| row.get(0),
            )
            .expect("lire le dernier stock");
        let line_count: i64 = conn
            .query_row("SELECT COUNT(*) FROM liste_achats", [], |row| row.get(0))
            .expect("compter les lignes");

        assert_eq!(total, 12000);
        assert_eq!(stock, 13);
        assert_eq!(line_count, 1);
    }

    #[test]
    fn failed_line_rolls_back_purchase_and_stock_changes() {
        let state = test_state();
        let lines = [
            NouvelleLigneAchat {
                inventory_item_id: 1,
                quantite: 5,
                prix_ligne: 12000,
            },
            NouvelleLigneAchat {
                inventory_item_id: 999,
                quantite: 1,
                prix_ligne: 100,
            },
        ];

        assert!(creer_achat(&state, &lines).is_err());
        let conn = state.0.lock().expect("verrouiller SQLite");
        let purchase_count: i64 = conn
            .query_row("SELECT COUNT(*) FROM achats", [], |row| row.get(0))
            .expect("compter les achats");
        let stock_count: i64 = conn
            .query_row("SELECT COUNT(*) FROM stock_history", [], |row| row.get(0))
            .expect("compter les stocks");

        assert_eq!(purchase_count, 0);
        assert_eq!(stock_count, 1);
    }
}
