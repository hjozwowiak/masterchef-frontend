import { useState } from "react";
import { api, ApiError, CategoryWithCount } from "../api";
import { useLoad } from "../useLoad";

function recipesLabel(n: number): string {
  return n === 1 ? "1 recipe" : n + " recipes";
}

function nameError(e: ApiError): string {
  return e.errors.name ? "Name " + e.errors.name.join(", ") : e.message;
}

interface RowProps {
  category: CategoryWithCount;
  onChanged: () => void;
  onOpen: (id: number) => void;
}

function CategoryRow({ category, onChanged, onOpen }: RowProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [error, setError] = useState<string | null>(null);

  const rename = () => {
    api.renameCategory(category.id, name).then(
      () => {
        setEditing(false);
        setError(null);
        onChanged();
      },
      (e: ApiError) => setError(nameError(e)),
    );
  };

  const remove = () => {
    const note = category.recipes_count ? " Its " + recipesLabel(category.recipes_count) + " stay, without this category." : "";
    if (!window.confirm("Delete the category \"" + category.name + "\"?" + note)) return;
    api.deleteCategory(category.id).then(onChanged, (e: Error) => setError(e.message));
  };

  if (editing) {
    return (
      <div className="catrow">
        <div className="inline">
          <input className="input inline__grow" value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn btn--small inline__btn" onClick={rename}>Save</button>
          <button className="btn btn--small btn--ghost inline__btn"
            onClick={() => {
              setEditing(false);
              setName(category.name);
              setError(null);
            }}>
            Cancel
          </button>
        </div>
        {error && <span className="fielderror">{error}</span>}
      </div>
    );
  }

  return (
    <div className="catrow">
      <div className="catrow__line">
        <button className="catrow__name" onClick={() => onOpen(category.id)}>{category.name}</button>
        <span className="small muted catrow__count">{recipesLabel(category.recipes_count)}</span>
        <button className="linkbtn" onClick={() => setEditing(true)}>Rename</button>
        <button className="linkbtn linkbtn--danger" onClick={remove}>Delete</button>
      </div>
      {error && <span className="fielderror">{error}</span>}
    </div>
  );
}

/** `onOpen` shows the recipe list filtered by that category. */
export default function CategoriesPage({ onOpen }: { onOpen: (id: number) => void }) {
  const categories = useLoad(() => api.categories(), []);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    api.createCategory(name).then(
      () => {
        setName("");
        setError(null);
        categories.reload();
      },
      (e: ApiError) => setError(nameError(e)),
    );
  };

  return (
    <div>
      <div className="toolbar">
        <h1 className="toolbar__title">Categories</h1>
      </div>
      <section className="card">
        <div className="inline">
          <input className="input inline__grow" value={name} placeholder="New category, e.g. Desery"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()} />
          <button className="btn btn--small inline__btn" onClick={add}>Add</button>
        </div>
        {error && <span className="fielderror">{error}</span>}
      </section>
      <section className="card">
        {categories.error && <p className="error">{categories.error}</p>}
        {categories.data && categories.data.length === 0 && (
          <p className="muted">No categories yet. Add them here or while editing a recipe.</p>
        )}
        {(categories.data || []).map((c) => (
          <CategoryRow key={c.id + ":" + c.name} category={c} onChanged={categories.reload} onOpen={onOpen} />
        ))}
      </section>
    </div>
  );
}
