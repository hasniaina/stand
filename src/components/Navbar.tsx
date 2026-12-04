import type { PageId } from "../types";

const links: { id: PageId; label: string }[] = [
  { id: "stock", label: "Stock" },
  { id: "achats", label: "Achats" },
  { id: "categories", label: "Catégories" },
  { id: "history", label: "Historique" },
];

type NavbarProps = {
  currentPage: PageId;
};

export function Navbar({ currentPage }: NavbarProps) {
  return (
    <header className="site-header">
      <a className="brand" href="#stock" aria-label="Stand Compta, accueil">
        <span className="brand-mark" aria-hidden="true">S</span>
        <span>Stand Stock</span>
      </a>
      <nav className="main-nav" aria-label="Navigation principale">
        {links.map((link) => (
          <a
            key={link.id}
            href={`#${link.id}`}
            aria-current={currentPage === link.id ? "page" : undefined}
            className={currentPage === link.id ? "nav-link nav-link-active" : "nav-link"}
          >
            {link.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
