import { useEffect, useRef, useState } from "react";
import { api, ApiError, Category, Photo, RecipeImport, Unit } from "../api";
import CategoryPicker from "../editor/CategoryPicker";
import { emptyForm, formFromDraft, formFromRecipe, mapErrors, RecipeForm, toInput } from "../editor/form";
import IngredientsEditor from "../editor/IngredientsEditor";
import InstructionsEditor from "../editor/InstructionsEditor";

function uniquePhotos(photos: Photo[]): Photo[] {
  const seen: Record<number, boolean> = {};
  return photos.filter((p) => (seen[p.id] ? false : (seen[p.id] = true)));
}

/**
 * Edits recipe `id`, or makes a new one: empty, or (with `importId`) filled in from that
 * import's draft. Saving a draft marks the import as saved.
 */
export default function RecipeEditPage({ id, importId }: { id: number | null; importId?: number }) {
  const blank = id === null && importId === undefined;
  const [form, setForm] = useState<RecipeForm | null>(blank ? emptyForm() : null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [source, setSource] = useState<RecipeImport | null>(null);
  const [showSource, setShowSource] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // The form as loaded, to know whether leaving would lose changes.
  const initial = useRef<string>(blank ? JSON.stringify(emptyForm()) : "");

  useEffect(() => {
    api.units().then(setUnits, (e: Error) => setMessage(e.message));
    api.categories().then(setCategories, (e: Error) => setMessage(e.message));
    if (id !== null) {
      api.recipe(id).then((r) => {
        const loaded = formFromRecipe(r);
        initial.current = JSON.stringify(loaded);
        setForm(loaded);
        setPhotos(uniquePhotos(r.photos.concat(r.cover_photo ? [r.cover_photo] : [])));
      }, (e: Error) => setMessage(e.message));
    } else if (importId !== undefined) {
      api.import(importId).then((imp) => {
        if (imp.status === "saved" && imp.recipe_id) return window.location.replace("#/recipes/" + imp.recipe_id);
        if (!imp.draft) return window.location.replace("#/imports/" + imp.id);
        const loaded = formFromDraft(imp.draft);
        // A draft counts as a change: leaving it asks first, so the AI's work isn't lost by a slip.
        initial.current = JSON.stringify(emptyForm());
        setForm(loaded);
        setPhotos(imp.photos);
        setSource(imp);
      }, (e: Error) => setMessage(e.message));
    }
  }, [id, importId]);

  const dirty = form !== null && JSON.stringify(form) !== initial.current;

  // Warn before closing or reloading the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
      return "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!form) return <p className={message ? "error" : "muted"}>{message || "Loading…"}</p>;

  const set = (changes: Partial<RecipeForm>) => setForm({ ...form, ...changes });

  const leave = () => {
    if (dirty && !window.confirm("Leave without saving your changes?")) return;
    window.location.hash = id !== null ? "/recipes/" + id : importId !== undefined ? "/imports" : "/";
  };

  const save = () => {
    const { input, keys } = toInput(form);
    if (importId !== undefined) input.import_id = importId;
    setSaving(true);
    setMessage(null);
    const request = id === null ? api.createRecipe(input) : api.updateRecipe(id, input);
    request.then(
      (recipe) => {
        initial.current = JSON.stringify(form);
        // Replace the editor in the history, so "back" from the recipe skips it.
        window.location.replace("#/recipes/" + recipe.id);
      },
      (e: ApiError) => {
        setSaving(false);
        setErrors(mapErrors(e.errors, keys));
        setMessage(e.message);
      },
    );
  };

  const field = (label: string, key: "title" | "description" | "source", placeholder: string) => (
    <label className="field">
      {label}
      {key === "description" ? (
        <textarea className="input" rows={2} value={form[key]} placeholder={placeholder}
          onChange={(e) => set({ [key]: e.target.value })} />
      ) : (
        <input className="input" value={form[key]} placeholder={placeholder}
          onChange={(e) => set({ [key]: e.target.value })} />
      )}
      {errors[key] && <span className="fielderror">{errors[key]}</span>}
    </label>
  );

  const numberField = (label: string, key: "servings" | "prep_minutes" | "cook_minutes") => (
    <label className="field row__item">
      {label}
      <input className="input" type="number" min="1" value={form[key]} onChange={(e) => set({ [key]: e.target.value })} />
      {errors[key] && <span className="fielderror">{errors[key]}</span>}
    </label>
  );

  const actions = (
    <div className="row">
      <button type="button" className="btn btn--ghost row__item" onClick={leave}>Cancel</button>
      <button type="button" className="btn row__item" disabled={saving} onClick={save}>{saving ? "Saving…" : "Save"}</button>
    </div>
  );

  return (
    <div>
      <div className="toolbar">
        <h1 className="toolbar__title">{id !== null ? "Edit recipe" : source ? "Check the draft" : "New recipe"}</h1>
      </div>

      {source && (
        <section className="card card--hint">
          <p className="hint__text">
            The AI filled this in. Check the amounts and steps, then save.
            {photos.length > 0 && " Your photos are under Instructions: insert them or make one the cover."}
          </p>
          {(source.text_input || source.transcript) && (
            <button type="button" className="linkbtn" onClick={() => setShowSource(!showSource)}>
              {showSource ? "Hide what you gave" : "Show what you gave"}
            </button>
          )}
          {showSource && source.text_input && (
            <div>
              <p className="cardlabel">Text</p>
              <p className="sourcetext">{source.text_input}</p>
            </div>
          )}
          {showSource && source.transcript && (
            <div>
              <p className="cardlabel">Recording, as heard</p>
              <p className="sourcetext">{source.transcript}</p>
            </div>
          )}
        </section>
      )}

      <section className="card">
        {field("Title", "title", "e.g. Pierogi ruskie")}
        {field("Short description", "description", "Optional")}
        <div className="row">
          {numberField("Servings", "servings")}
          {numberField("Prep (min)", "prep_minutes")}
          {numberField("Cook (min)", "cook_minutes")}
        </div>
        {field("Source", "source", "Optional: a link, a book, \"Babcia\"")}
      </section>

      <section className="card">
        <h2>Categories</h2>
        <CategoryPicker categories={categories} selectedIds={form.category_ids} newNames={form.category_names}
          error={errors.category_ids || errors.category_names}
          onChange={(ids, names) => set({ category_ids: ids, category_names: names })} />
      </section>

      <section className="card">
        <h2>Ingredients</h2>
        <IngredientsEditor sections={form.sections} units={units} errors={errors}
          onChange={(sections) => set({ sections })} />
      </section>

      <section className="card">
        <h2>Instructions</h2>
        <InstructionsEditor value={form.instructions_md} photos={photos} coverId={form.cover_photo_id}
          error={errors.instructions_md || errors.cover_photo}
          onChange={(instructions_md) => setForm((f) => (f ? { ...f, instructions_md } : f))}
          onPhotoAdded={(photo) => setPhotos((list) => uniquePhotos(list.concat([photo])))}
          onCover={(cover_photo_id) => set({ cover_photo_id })} />
      </section>

      {message && <p className="error">{message}</p>}
      {actions}
    </div>
  );
}
