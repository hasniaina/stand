import { useState } from "react";
import { ListSearch } from "../components/ListSearch";
import type { Category } from "../types";

type CategoriesPageProps = {
  categories: Category[];
};

export function CategoriesPage({ categories }: CategoriesPageProps) {
  const [search, setSearch] = useState("");
  const filteredCategories = categories.filter((category) =>
    category.name.toLocaleLowerCase("fr").includes(search.toLocaleLowerCase("fr")),
  );

  return (
    <section className="page-section" aria-labelledby="categories-title">
      <div className="page-heading">
        <p className="eyebrow">Organisation</p>
        <h1 id="categories-title">Catégories</h1>
        <p>Les catégories utilisées pour classer les articles de votre stock.</p>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <h2>Catégories enregistrées</h2>
          <span className="item-count">{filteredCategories.length} catégorie(s)</span>
        </div>
        <ListSearch id="categories" label="les catégories" query={search} onSearch={setSearch} />
        {filteredCategories.length ? (
          <ul className="category-list">
            {filteredCategories.map((category) => (
              <li key={category.id}>
                <span className="category-dot" aria-hidden="true" />
                <span>{category.name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-state">
            {search ? "Aucune catégorie ne correspond à cette recherche." : "Aucune catégorie disponible."}
          </p>
        )}
      </section>
    </section>
  );
}
