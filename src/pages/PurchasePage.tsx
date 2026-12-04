import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { InventoryItem, ListResponse, PurchaseLine } from "../types";

type PurchasePageProps = {
  onCreatePurchase: (lines: PurchaseLine[]) => Promise<number>;
  onError: (message: string) => void;
};

type DraftLine = PurchaseLine & {
  item: InventoryItem;
  key: number;
};

const moneyFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

export function PurchasePage({ onCreatePurchase, onError }: PurchasePageProps) {
  const [search, setSearch] = useState("");
  const [matches, setMatches] = useState<InventoryItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [linePrice, setLinePrice] = useState("");
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedPurchase, setCompletedPurchase] = useState<number | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const quantityRef = useRef<HTMLInputElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const nextLineKey = useRef(0);

  useEffect(() => {
    let active = true;
    setIsSearching(true);
    const timeout = window.setTimeout(() => {
      invoke<ListResponse<InventoryItem>>("get_inventory_items", {
        search: search.trim(),
        limit: 50,
        offset: 0,
      }).then((result) => {
        if (active) {
          setMatches(result.items);
          setIsSearching(false);
        }
      }).catch((error: unknown) => {
        if (active) {
          setIsSearching(false);
          onError(error instanceof Error ? error.message : String(error));
        }
      });
    }, search.trim() ? 120 : 0);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [onError, search]);

  const total = lines.reduce((sum, line) => sum + line.prix_ligne, 0);

  function chooseItem(item: InventoryItem) {
    setSelectedItem(item);
    setSearch("");
    setCompletedPurchase(null);
    window.requestAnimationFrame(() => quantityRef.current?.focus());
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" && search.trim() && matches.length > 0) {
      event.preventDefault();
      chooseItem(matches[0]);
    }
  }

  function handleQuantityKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      priceRef.current?.focus();
    }
  }

  function addLine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onError("");

    const parsedQuantity = Number(quantity);
    const parsedPrice = Number(linePrice);
    if (!selectedItem) {
      onError("Choisissez un article avant d’ajouter la ligne.");
      searchRef.current?.focus();
      return;
    }
    if (!Number.isSafeInteger(parsedQuantity) || parsedQuantity <= 0) {
      onError("La quantité doit être un nombre entier supérieur à 0.");
      quantityRef.current?.focus();
      return;
    }
    if (!Number.isSafeInteger(parsedPrice) || parsedPrice < 0) {
      onError("Le montant doit être un nombre entier positif ou nul.");
      priceRef.current?.focus();
      return;
    }
    if (!Number.isSafeInteger(total + parsedPrice)) {
      onError("Le total de l'achat dépasse la limite autorisée.");
      priceRef.current?.focus();
      return;
    }

    setLines((current) => [
      ...current,
      {
        key: nextLineKey.current++,
        item: selectedItem,
        inventory_item_id: selectedItem.id,
        quantite: parsedQuantity,
        prix_ligne: parsedPrice,
      },
    ]);
    setSelectedItem(null);
    setQuantity("1");
    setLinePrice("");
    setCompletedPurchase(null);
    window.requestAnimationFrame(() => searchRef.current?.focus());
  }

  async function submitPurchase() {
    if (lines.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    onError("");
    try {
      const purchaseId = await onCreatePurchase(
        lines.map(({ inventory_item_id, quantite, prix_ligne }) => ({
          inventory_item_id,
          quantite,
          prix_ligne,
        })),
      );
      setLines([]);
      setCompletedPurchase(purchaseId);
      setSelectedItem(null);
      setSearch("");
      setQuantity("1");
      setLinePrice("");
      window.requestAnimationFrame(() => searchRef.current?.focus());
    } catch (error) {
      onError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="page-section purchase-page" aria-labelledby="purchase-title">
      <div className="page-heading">
        <p className="eyebrow">Entrée rapide</p>
        <h1 id="purchase-title">Nouvel achat</h1>
      </div>

      {completedPurchase !== null && (
        <p className="notice notice-success" role="status">
          Achat n° {completedPurchase} enregistré. Le stock a été mis à jour.
        </p>
      )}

      <section className="panel purchase-entry" aria-labelledby="purchase-line-title">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Étape 1</p>
            <h2 id="purchase-line-title">Ajouter un article</h2>
          </div>
          <span className="keyboard-hint">Entrée pour valider chaque champ</span>
        </div>

        <div className="purchase-product-picker">
          <label htmlFor="purchase-product-search">Article</label>
          {selectedItem ? (
            <div className="selected-product">
              <span>
                <strong>{selectedItem.name}</strong>
                <small>Stock actuel : {selectedItem.stock_actu} {selectedItem.unit}</small>
              </span>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setSelectedItem(null);
                  window.requestAnimationFrame(() => searchRef.current?.focus());
                }}
              >
                Changer
              </button>
            </div>
          ) : (
            <>
              <input
                ref={searchRef}
                id="purchase-product-search"
                type="search"
                autoComplete="off"
                autoFocus
                placeholder="Tapez le nom de l’article puis Entrée"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setMatches([]);
                  setIsSearching(true);
                  setCompletedPurchase(null);
                }}
                onKeyDown={handleSearchKeyDown}
              />
              {isSearching && search.trim() && (
                <p className="purchase-search-status" role="status">Recherche…</p>
              )}
              {!isSearching && search.trim() && matches.length === 0 && (
                <p className="purchase-search-status">Aucun article trouvé.</p>
              )}
              {matches.length > 0 && (
                <div className="purchase-suggestions" role="group" aria-label="Articles disponibles">
                  {matches.slice(0, 8).map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => chooseItem(item)}
                    >
                      <span>{item.name}</span>
                      <small>{item.stock_actu} {item.unit} en stock</small>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <form className="purchase-line-form" onSubmit={addLine}>
          <label>
            Quantité
            <input
              ref={quantityRef}
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              onKeyDown={handleQuantityKeyDown}
              disabled={!selectedItem}
              aria-label="Quantité achetée"
            />
          </label>
          <label>
            Montant de la ligne
            <input
              ref={priceRef}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              placeholder="Ex. 12500"
              value={linePrice}
              onChange={(event) => setLinePrice(event.target.value)}
              disabled={!selectedItem}
              aria-label="Montant total de cette ligne"
            />
          </label>
          <button className="button-primary" type="submit" disabled={!selectedItem}>
            Ajouter la ligne
          </button>
        </form>
      </section>

      <section className="panel" aria-labelledby="purchase-cart-title">
        <div className="panel-heading">
          <h2 id="purchase-cart-title">Articles de cet achat</h2>
          <span className="item-count">{lines.length} ligne(s)</span>
        </div>
        {lines.length ? (
          <>
            <div className="table-scroll">
              <table className="purchase-table">
                <thead>
                  <tr>
                    <th scope="col">Article</th>
                    <th scope="col">Quantité</th>
                    <th scope="col">Montant</th>
                    <th scope="col"><span className="visually-hidden">Action</span></th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line) => (
                    <tr key={line.key}>
                      <th scope="row">{line.item.name}</th>
                      <td>{line.quantite} {line.item.unit}</td>
                      <td>{moneyFormat.format(line.prix_ligne)}</td>
                      <td>
                        <button
                          className="text-button remove-line"
                          type="button"
                          onClick={() => setLines((current) => current.filter((entry) => entry.key !== line.key))}
                          aria-label={`Retirer ${line.item.name}`}
                        >
                          Retirer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row" colSpan={2}>Total de l’achat</th>
                    <td colSpan={2}>{moneyFormat.format(total)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <div className="purchase-submit">
              <span>{lines.length} article(s) · Total {moneyFormat.format(total)}</span>
              <button
                className="button-primary purchase-submit-button"
                type="button"
                onClick={submitPurchase}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Enregistrement…" : "Valider l’achat"}
              </button>
            </div>
          </>
        ) : (
          <p className="empty-state">Aucune ligne ajoutée. Commencez par rechercher un article.</p>
        )}
      </section>
    </section>
  );
}
