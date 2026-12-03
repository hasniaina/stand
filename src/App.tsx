import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

type Category = {
  id: number;
  name: string;
};

type InventoryItem = {
  id: number;
  name: string;
  category_id: number;
  category_name: string;
  unit: string;
  unit_cost_cents: number;
  stock_qty: number;
  min_stock_qty: number;
  waste_rate: number;
};

export default function App() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<number>(1);
  const [unit, setUnit] = useState("unite");
  const [unitCostCents, setUnitCostCents] = useState(10);
  const [stockQty, setStockQty] = useState(500);

  async function loadData() {
    const [cats, list] = await Promise.all([
      invoke<Category[]>("get_categories"),
      invoke<InventoryItem[]>("get_inventory_items"),
    ]);
    setCategories(cats);
    setItems(list);
    if (cats.length > 0 && !cats.some((c) => c.id === categoryId)) {
      setCategoryId(cats[0].id);
    }
  }

  useEffect(() => {
    loadData().catch(console.error);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    await invoke<number>("add_inventory_item", {
      item: {
        name,
        category_id: categoryId,
        unit,
        unit_cost_cents: Number(unitCostCents),
        stock_qty: Number(stockQty),
        min_stock_qty: 0,
        waste_rate: 0.02,
      },
    });

    setName("");
    await loadData();
  }

  return (
    <main style={{ padding: "1.5rem", fontFamily: "sans-serif" }}>
      <h1>Stock — Stand</h1>

      <form onSubmit={handleSubmit} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
        <input
          placeholder="Nom (ex. Poisson)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <select value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))}>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <input
          placeholder="Unité (g, unite...)"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          style={{ width: "90px" }}
        />
        <input
          type="number"
          placeholder="Coût unitaire"
          value={unitCostCents}
          onChange={(e) => setUnitCostCents(Number(e.target.value))}
          style={{ width: "110px" }}
        />
        <input
          type="number"
          step="any"
          placeholder="Stock"
          value={stockQty}
          onChange={(e) => setStockQty(Number(e.target.value))}
          style={{ width: "100px" }}
        />
        <button type="submit">Ajouter</button>
      </form>

      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <strong>{item.name}</strong> ({item.category_name}) — {item.stock_qty} {item.unit} — {item.unit_cost_cents} / {item.unit}
          </li>
        ))}
      </ul>
    </main>
  );
}