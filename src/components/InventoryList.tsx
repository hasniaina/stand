import type { InventoryItem } from "../types";
import archiveIcon from "../assets/icons/download.png";

type InventoryListProps = {
  items: InventoryItem[];
  archivingId: number | null;
  onArchive: (item: InventoryItem) => void;
};

export function InventoryList({ items, archivingId, onArchive }: InventoryListProps) {
  if (!items.length) {
    return <p className="empty-state">Aucun article en stock pour le moment.</p>;
  }

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">Article</th>
            <th scope="col">Catégorie</th>
            <th scope="col">Stock actuel</th>
            <th scope="col">Taux de perte</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <th scope="row">{item.name}</th>
              <td>{item.category_name}</td>
              <td>{item.stock_actu} {item.unit}</td>
              <td>{new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 1 }).format(item.waste_rate)}</td>
              <td>
                <button
                  className="button-archive"
                  type="button"
                  onClick={() => onArchive(item)}
                  disabled={archivingId !== null}
                  aria-label={`Archiver ${item.name}`}
                  title={`Archiver ${item.name}`}
                >
                  <img src={archiveIcon} alt="" aria-hidden="true" />
                  {archivingId === item.id ? "Archivage…" : "Archiver"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
