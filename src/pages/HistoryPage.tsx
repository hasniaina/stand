import { ListPagination } from "../components/ListPagination";
import { ListSearch } from "../components/ListSearch";
import type { ListResponse, StockHistoryEntry } from "../types";

type HistoryPageProps = {
  history: ListResponse<StockHistoryEntry>;
  search: string;
  offset: number;
  limit: number;
  onSearch: (query: string) => void;
  onPageChange: (offset: number) => void;
};

function formatDate(value: string) {
  const date = new Date(`${value.replace(" ", "T")}Z`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function HistoryPage({ history, search, offset, limit, onSearch, onPageChange }: HistoryPageProps) {
  return (
    <section className="page-section" aria-labelledby="history-title">
      <div className="page-heading">
        <p className="eyebrow">Suivi des mouvements</p>
        <h1 id="history-title">Historique du stock</h1>
        <p>Retrouvez les quantités enregistrées pour chaque article.</p>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <h2>Mouvements enregistrés</h2>
          <span className="item-count">{history.total} mouvement(s)</span>
        </div>
        <ListSearch id="history" label="l’historique" query={search} onSearch={onSearch} />
        {history.total ? (
          <>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Article</th>
                    <th scope="col">Quantité enregistrée</th>
                    <th scope="col">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {history.items.map((entry) => (
                    <tr key={entry.id}>
                      <th scope="row">{entry.item_name}</th>
                      <td>{entry.stock_actu}</td>
                      <td>{formatDate(entry.date_creation)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ListPagination total={history.total} offset={offset} limit={limit} onPageChange={onPageChange} />
          </>
        ) : (
          <p className="empty-state">
            {search
              ? "Aucun mouvement ne correspond à cette recherche."
              : "Aucun mouvement de stock enregistré pour le moment."}
          </p>
        )}
      </section>
    </section>
  );
}
