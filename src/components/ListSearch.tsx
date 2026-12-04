import { useEffect, useState } from "react";

type ListSearchProps = {
  id: string;
  label: string;
  query: string;
  onSearch: (query: string) => void;
};

export function ListSearch({ id, label, query, onSearch }: ListSearchProps) {
  const [value, setValue] = useState(query);

  useEffect(() => {
    setValue(query);
  }, [query]);

  useEffect(() => {
    const timeout = window.setTimeout(() => onSearch(value.trim()), 250);
    return () => window.clearTimeout(timeout);
  }, [onSearch, value]);

  return (
    <div className="list-search">
      <label htmlFor={`search-${id}`}>Rechercher {label}</label>
      <input
        id={`search-${id}`}
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={`Rechercher ${label.toLowerCase()}…`}
        autoComplete="off"
      />
    </div>
  );
}
