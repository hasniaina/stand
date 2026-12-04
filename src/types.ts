export type Category = {
  id: number;
  name: string;
};

export type InventoryItem = {
  id: number;
  name: string;
  category_id: number;
  category_name: string;
  unit: string;
  stock_actu: number;
  waste_rate: number;
  active: number;
  created_at: string;
};

export type NewInventoryItem = {
  name: string;
  category_id: number;
  unit: string;
  stock_actu: number;
  waste_rate: number;
};

export type StockHistoryEntry = {
  id: number;
  item_name: string;
  stock_actu: number;
  date_creation: string;
};

export type ListResponse<T> = {
  items: T[];
  total: number;
};

export type PurchaseLine = {
  inventory_item_id: number;
  quantite: number;
  prix_ligne: number;
};

export type PageId = "stock" | "categories" | "history" | "achats";
