import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Navbar } from "./components/Navbar";
import { CategoriesPage } from "./pages/CategoriesPage";
import { HistoryPage } from "./pages/HistoryPage";
import { InventoryPage } from "./pages/InventoryPage";
import { PurchasePage } from "./pages/PurchasePage";
import type { Category, InventoryItem, ListResponse, PageId, PurchaseLine, StockHistoryEntry } from "./types";

const PAGE_SIZE = 50;

function getPageFromHash(): PageId {
  const page = window.location.hash.slice(1);
  return page === "categories" || page === "history" || page === "achats" ? page : "stock";
}

export default function App() {
  const [page, setPage] = useState<PageId>(getPageFromHash);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<ListResponse<InventoryItem>>({ items: [], total: 0 });
  const [history, setHistory] = useState<ListResponse<StockHistoryEntry>>({ items: [], total: 0 });
  const [itemSearch, setItemSearch] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [itemOffset, setItemOffset] = useState(0);
  const [historyOffset, setHistoryOffset] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const updatePage = () => setPage(getPageFromHash());
    window.addEventListener("hashchange", updatePage);
    invoke<Category[]>("get_categories").then(setCategories).catch((loadError: unknown) => {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    });

    return () => window.removeEventListener("hashchange", updatePage);
  }, []);

  useEffect(() => {
    let active = true;
    invoke<ListResponse<InventoryItem>>("get_inventory_items", {
      search: itemSearch,
      limit: PAGE_SIZE,
      offset: itemOffset,
    }).then((result) => {
      if (active) setItems(result);
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : String(loadError));
    });

    return () => {
      active = false;
    };
  }, [itemSearch, itemOffset, refreshKey]);

  useEffect(() => {
    let active = true;
    invoke<ListResponse<StockHistoryEntry>>("get_stock_history", {
      search: historySearch,
      limit: PAGE_SIZE,
      offset: historyOffset,
    }).then((result) => {
      if (active) setHistory(result);
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : String(loadError));
    });

    return () => {
      active = false;
    };
  }, [historySearch, historyOffset, refreshKey]);

  async function addInventoryItem(item: Omit<InventoryItem, "id" | "category_name" | "active" | "created_at">) {
    setError(null);
    await invoke<number>("add_inventory_item", { item });
    setRefreshKey((key) => key + 1);
  }

  async function archiveInventoryItem(item: InventoryItem) {
    setError(null);
    await invoke<void>("archive_inventory_item", { id: item.id });
    setItemOffset(0);
    setRefreshKey((key) => key + 1);
  }

  async function createPurchase(lines: PurchaseLine[]) {
    setError(null);
    const purchaseId = await invoke<number>("create_purchase", { lines });
    setRefreshKey((key) => key + 1);
    return purchaseId;
  }

  const updateItemSearch = useCallback((search: string) => {
    setItemSearch(search);
    setItemOffset(0);
  }, []);

  const updateHistorySearch = useCallback((search: string) => {
    setHistorySearch(search);
    setHistoryOffset(0);
  }, []);

  return (
    <>
      <Navbar currentPage={page} />
      <main className="app-content">
        {error && (
          <div className="notice notice-error" role="alert">
            Une erreur est survenue : {error}
          </div>
        )}

        {page === "stock" && (
          <InventoryPage
            categories={categories}
            items={items}
            search={itemSearch}
            offset={itemOffset}
            limit={PAGE_SIZE}
            onSearch={updateItemSearch}
            onPageChange={setItemOffset}
            onAddItem={addInventoryItem}
            onArchiveItem={archiveInventoryItem}
            onError={(message) => setError(message)}
          />
        )}
        {page === "categories" && <CategoriesPage categories={categories} />}
        {page === "achats" && (
          <PurchasePage onCreatePurchase={createPurchase} onError={setError} />
        )}
        {page === "history" && (
          <HistoryPage
            history={history}
            search={historySearch}
            offset={historyOffset}
            limit={PAGE_SIZE}
            onSearch={updateHistorySearch}
            onPageChange={setHistoryOffset}
          />
        )}
      </main>
    </>
  );
}
