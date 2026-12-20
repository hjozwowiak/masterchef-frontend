import { useEffect, useState } from "react";
import { api } from "../api";
import { formatMinutes } from "../format";
import { navigate } from "../router";
import { useLoad } from "../useLoad";

interface Props {
  categoryId: number | null;
  onCategory: (id: number | null) => void;
  query: string;
  onQuery: (query: string) => void;
  restoreScroll: () => void;
}

export default function RecipeListPage({ categoryId, onCategory, query, onQuery, restoreScroll }: Props) {
  // What is typed; `query` follows it 300 ms after the last key, so typing doesn't send a
  // request per letter.
  const [typed, setTyped] = useState(query);
  const categories = useLoad(() => api.categories(), []);
  const recipes = useLoad(() => api.recipes(categoryId, query), [categoryId, query]);

  useEffect(() => {
    if (typed === query) return undefined;
    const timer = window.setTimeout(() => onQuery(typed), 300);
    return () => window.clearTimeout(timer);
  }, [typed, query, onQuery]);

  // Back from a recipe: return to where the list was, once it is drawn again.
  useEffect(() => {
    if (recipes.data) restoreScroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipes.data]);

  const chips = (categories.data || []).filter((c) => c.recipes_count > 0 || c.id === categoryId);
  const searching = query.trim() !== "";

  let empty = "No recipes yet. Add the first one.";
  if (searching) empty = "Nothing found for \"" + query.trim() + "\"" + (categoryId ? " in this category." : ".");
  else if (categoryId) empty = "No recipes in this category.";

  return (
    <div>
      <div className="toolbar">
        <h1 className="toolbar__title">Recipes</h1>
        <button className="btn btn--small" onClick={() => navigate("/recipes/new")}>+ New recipe</button>
      </div>

      <div className="search">
        <input className="input search__input" type="search" value={typed}
          placeholder="Search: name, ingredient, e.g. pierogi, kurczak"
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              onQuery(typed);
              (e.target as HTMLInputElement).blur();
            }
          }} />
        {typed !== "" && (
          <button className="search__clear" aria-label="Clear search"
            onClick={() => {
              setTyped("");
              onQuery("");
            }}>
            ✕
          </button>
        )}
      </div>

      {chips.length > 0 && (
        <div className="chips">
          <button className={"chip" + (categoryId === null ? " chip--on" : "")} onClick={() => onCategory(null)}>
            All
          </button>
          {chips.map((c) => (
            <button key={c.id} className={"chip" + (c.id === categoryId ? " chip--on" : "")}
              onClick={() => onCategory(c.id === categoryId ? null : c.id)}>
              {c.name} <span className="chip__count">{c.recipes_count}</span>
            </button>
          ))}
        </div>
      )}

      {recipes.error && <p className="error">{recipes.error}</p>}
      {recipes.loading && !recipes.data && <p className="muted">Loading…</p>}
      {recipes.data && recipes.data.length === 0 && (
        <section className="card">
          <p className="muted">{empty}</p>
        </section>
      )}
      {searching && recipes.data && recipes.data.length > 0 && (
        <p className="small muted">
          {recipes.data.length === 1 ? "1 recipe" : recipes.data.length + " recipes"}, best matches first
        </p>
      )}

      <div className="tiles">
        {(recipes.data || []).map((r) => {
          const meta = [r.total_minutes ? formatMinutes(r.total_minutes) : null, r.servings ? r.servings + " serv." : null]
            .filter(Boolean)
            .join(" · ");
          return (
            <div key={r.id} className="tiles__cell">
              <a className="tile" href={"#/recipes/" + r.id}>
                <span className="tile__photo">
                  {r.thumb_url ? <img src={r.thumb_url} alt="" /> : <span className="tile__nophoto">🍳</span>}
                </span>
                <span className="tile__body">
                  <span className="tile__title">{r.title}</span>
                  {meta && <span className="tile__meta">{meta}</span>}
                </span>
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
}
