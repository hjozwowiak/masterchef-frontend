import { MouseEvent, useState } from "react";
import { api } from "../api";
import { formatMinutes } from "../format";
import { navigate } from "../router";
import { useLoad } from "../useLoad";

export default function RecipePage({ id }: { id: number }) {
  const recipe = useLoad(() => api.recipe(id), [id]);
  // Ingredients crossed out while cooking ("section-index" keys); not saved.
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  if (recipe.error) return <p className="error">{recipe.error}</p>;
  if (!recipe.data) return <p className="muted">Loading…</p>;
  const r = recipe.data;

  const remove = () => {
    if (!window.confirm("Delete \"" + r.title + "\"? This cannot be undone.")) return;
    api.deleteRecipe(r.id).then(() => navigate("/"), (e: Error) => setError(e.message));
  };

  // A photo in the instructions opens in full size.
  const openPhoto = (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.tagName === "IMG") {
      window.open((target as HTMLImageElement).src.replace(/\/medium$/, "/large"), "_blank");
    }
  };

  const facts = [
    r.servings ? ["Servings", String(r.servings)] : null,
    r.prep_minutes ? ["Prep", formatMinutes(r.prep_minutes)] : null,
    r.cook_minutes ? ["Cook", formatMinutes(r.cook_minutes)] : null,
  ].filter(Boolean) as string[][];

  return (
    <div className="recipe">
      <div className="toolbar">
        <button className="linkbtn" onClick={() => navigate("/")}>‹ Recipes</button>
        <span>
          <button className="btn btn--small btn--ghost" onClick={() => navigate("/recipes/" + r.id + "/edit")}>Edit</button>
        </span>
      </div>

      <section className="card">
        {r.cover_photo && (
          <img className="recipe__cover" src={r.cover_photo.urls.medium} alt={r.cover_photo.caption || ""}
            onClick={() => window.open(r.cover_photo!.urls.large, "_blank")} />
        )}
        <h1 className="recipe__title">{r.title}</h1>
        {r.categories.length > 0 && (
          <p className="recipe__cats">
            {r.categories.map((c) => <span key={c.id} className="tag">{c.name}</span>)}
          </p>
        )}
        {r.description && <p className="recipe__description">{r.description}</p>}
        {facts.length > 0 && (
          <div className="facts">
            {facts.map((f) => (
              <span key={f[0]} className="facts__item">
                <span className="facts__label">{f[0]}</span>
                {f[1]}
              </span>
            ))}
          </div>
        )}
        {r.source && (
          <p className="small muted">
            Source: {/^https?:\/\//.test(r.source) ? <a href={r.source} target="_blank" rel="noreferrer">{r.source}</a> : r.source}
          </p>
        )}
      </section>

      <div className="recipe__columns">
        {r.ingredient_sections.length > 0 && (
          <section className="card recipe__ingredients">
            <h2>Ingredients</h2>
            {r.ingredient_sections.map((section, s) => (
              <div key={s} className="ingsection">
                {section.title && <h3 className="ingsection__title">{section.title}</h3>}
                <ul className="inglist">
                  {section.ingredients.map((ing, i) => {
                    const key = s + "-" + i;
                    return (
                      <li key={key} className={"ing" + (done[key] ? " ing--done" : "")}
                        onClick={() => setDone({ ...done, [key]: !done[key] })}>
                        {ing.amount_label && <span className="ing__amount">{ing.amount_label}</span>}
                        <span className="ing__name">{ing.name}</span>
                        {ing.note && <span className="ing__note">, {ing.note}</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            <p className="small muted">Tap an ingredient to cross it out.</p>
          </section>
        )}

        <section className="card recipe__steps">
          <h2>Instructions</h2>
          {r.instructions_html ? (
            <div className="note" onClick={openPhoto} dangerouslySetInnerHTML={{ __html: r.instructions_html }} />
          ) : (
            <p className="muted">No instructions yet.</p>
          )}
        </section>
      </div>

      {error && <p className="error">{error}</p>}
      <button className="btn btn--block btn--danger-ghost" onClick={remove}>Delete recipe</button>
    </div>
  );
}
