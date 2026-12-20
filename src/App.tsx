import { useEffect, useRef, useState } from "react";
import CategoriesPage from "./pages/CategoriesPage";
import ImportPage from "./pages/ImportPage";
import ImportsPage from "./pages/ImportsPage";
import RecipeEditPage from "./pages/RecipeEditPage";
import RecipeListPage from "./pages/RecipeListPage";
import RecipePage from "./pages/RecipePage";
import SettingsPage from "./pages/SettingsPage";
import { navigate, Route, useRoute } from "./router";

// Home Manager (the hub) runs on the same address: 5173 when this is the dev server (5177),
// 4173 for the preview/production build (4177) used on the tablet.
function homeUrl(): string {
  const port = window.location.port === "5177" ? "5173" : "4173";
  return window.location.protocol + "//" + window.location.hostname + ":" + port + "/";
}

const TABS: { page: Route["page"]; path: string; label: string }[] = [
  { page: "list", path: "/", label: "Recipes" },
  { page: "imports", path: "/imports", label: "Import" },
  { page: "categories", path: "/categories", label: "Categories" },
  { page: "settings", path: "/settings", label: "Settings" },
];

function tabOf(route: Route): Route["page"] {
  if (route.page === "import") return "imports";
  return route.page === "recipe" || route.page === "edit" ? "list" : route.page;
}

export default function App() {
  const route = useRoute();
  // Kept here so the list keeps its filter and scroll position after opening a recipe.
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const listScroll = useRef(0);
  const previousPage = useRef(route.page);

  useEffect(() => {
    if (previousPage.current === "list" && route.page !== "list") listScroll.current = window.pageYOffset;
    if (route.page !== "list") window.scrollTo(0, 0);
    previousPage.current = route.page;
  }, [route]);

  return (
    <div className="app">
      <div className="titlebar">
        <a className="titlebar__icon" href={homeUrl()} title="Home Manager" aria-label="Home Manager">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3L12 3z" />
          </svg>
        </a>
        MasterChef
      </div>
      <main className={"content" + (route.page === "edit" ? " content--notabs" : "")}>
        {route.page === "list" && (
          <RecipeListPage categoryId={categoryId} onCategory={setCategoryId} query={query} onQuery={setQuery}
            restoreScroll={() => window.scrollTo(0, listScroll.current)} />
        )}
        {route.page === "recipe" && <RecipePage key={route.id} id={route.id} />}
        {route.page === "edit" && (
          <RecipeEditPage key={route.id + "/" + route.importId} id={route.id} importId={route.importId} />
        )}
        {route.page === "imports" && <ImportsPage />}
        {route.page === "import" && <ImportPage key={route.id} id={route.id} />}
        {route.page === "categories" && (
          <CategoriesPage
            onOpen={(id) => {
              setCategoryId(id);
              listScroll.current = 0;
              navigate("/");
            }}
          />
        )}
        {route.page === "settings" && <SettingsPage />}
      </main>
      {route.page !== "edit" && (
        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t.page} className={"tabs__item" + (t.page === tabOf(route) ? " tabs__item--on" : "")}
              onClick={() => {
                if (t.page === "list") listScroll.current = 0;
                navigate(t.path);
              }}>
              {t.label}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
