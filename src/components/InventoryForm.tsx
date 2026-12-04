import { useState, type FormEvent } from "react";
import { FormField } from "./FormField";
import type { Category, NewInventoryItem } from "../types";
import addIcon from "../assets/icons/add-button.png";

type InventoryFormProps = {
  categories: Category[];
  onSubmit: (item: NewInventoryItem) => Promise<void>;
  onError: (message: string) => void;
};

export function InventoryForm({ categories, onSubmit, onError }: InventoryFormProps) {
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [unit, setUnit] = useState("unite");
  const [stockActu, setStockActu] = useState("0");
  const [wasteRate, setWasteRate] = useState("0");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onError("");

    if (!categories.length) {
      onError("Ajoutez une catégorie avant de créer un article.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        category_id: Number(categoryId || categories[0].id),
        unit: unit.trim(),
        stock_actu: Number(stockActu),
        waste_rate: Number(wasteRate) / 100,
      });
      setName("");
      setStockActu("0");
    } catch (error) {
      onError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="inventory-form" onSubmit={handleSubmit}>
      <FormField label="Nom de l’article" htmlFor="item-name">
        <input
          id="item-name"
          name="name"
          autoComplete="off"
          placeholder="Ex. Poisson"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </FormField>
      <FormField label="Catégorie" htmlFor="item-category">
        <select
          id="item-category"
          name="category_id"
          value={categoryId || (categories[0]?.id ?? "")}
          onChange={(event) => setCategoryId(event.target.value)}
          required
          disabled={!categories.length}
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
      </FormField>
      <FormField label="Unité de mesure" htmlFor="item-unit">
        <input
          id="item-unit"
          name="unit"
          placeholder="g, kg, L, unité…"
          value={unit}
          onChange={(event) => setUnit(event.target.value)}
          required
        />
      </FormField>

      <button className="button-primary" type="submit" disabled={isSubmitting || !categories.length}>
        {/* <img className="button-icon" src={addIcon} alt="" aria-hidden="true" /> */}
        {isSubmitting ? "Ajout en cours…" : "Ajouter l’article"}
      </button>
    </form>
  );
}
