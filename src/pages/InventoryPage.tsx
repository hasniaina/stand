import { useState } from "react";
import { InventoryForm } from "../components/InventoryForm";
import { InventoryList } from "../components/InventoryList";
import { ListPagination } from "../components/ListPagination";
import { ListSearch } from "../components/ListSearch";
import type { Category, InventoryItem, ListResponse, NewInventoryItem } from "../types";

type InventoryPageProps = {
  categories: Category[];
  items: ListResponse<InventoryItem>;
  search: string;
  offset: number;
  limit: number;
  onSearch: (query: string) => void;
  onPageChange: (offset: number) => void;
  onAddItem: (item: NewInventoryItem) => Promise<void>;
  onArchiveItem: (item: InventoryItem) => Promise<void>;
  onError: (message: string) => void;
};

export function InventoryPage({
  categories,
  items,
  search,
  offset,
  limit,
  onSearch,
  onPageChange,
  onAddItem,
  onArchiveItem,
  onError,
}: InventoryPageProps) {
  const [archivingId, setArchivingId] = useState<number | null>(null);

  async function archiveItem(item: InventoryItem) {
    if (!window.confirm(`Archiver l’article « ${item.name} » ?`)) return;

    setArchivingId(item.id);
    try {
      await onArchiveItem(item);
    } catch (error) {
      onError(error instanceof Error ? error.message : String(error));
    } finally {
      setArchivingId(null);
    }
  }

  return (
    <section className="page-section" aria-labelledby="stock-title">
      <div className="page-heading">
        <p className="eyebrow">Gestion des articles</p>
        <h1 id="stock-title">Stock</h1>
        <p>Consultez les quantités disponibles et ajoutez des articles à votre inventaire.</p>
      </div>

      <section className="panel" aria-labelledby="add-item-title">
        <div className="panel-heading">
          <h2 id="add-item-title">Ajouter un article</h2>
        </div>
        <InventoryForm categories={categories} onSubmit={onAddItem} onError={onError} />
      </section>

      <section className="panel" aria-labelledby="inventory-title">
        <div className="panel-heading">
          <h2 id="inventory-title">Articles enregistrés</h2>
          <span className="item-count">{items.total} article(s)</span>
        </div>
        <ListSearch id="inventory" label="des articles" query={search} onSearch={onSearch} />
        {items.total ? (
          <>
            <InventoryList items={items.items} archivingId={archivingId} onArchive={archiveItem} />
            <ListPagination total={items.total} offset={offset} limit={limit} onPageChange={onPageChange} />
          </>
        ) : (
          <p className="empty-state">
            {search ? "Aucun article ne correspond à cette recherche." : "Aucun article en stock pour le moment."}
          </p>
        )}
      </section>
    </section>
  );
}
