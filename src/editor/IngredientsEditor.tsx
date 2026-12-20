import { Unit } from "../api";
import { emptyIngredient, emptySection, FormIngredient, FormSection } from "./form";

interface Props {
  sections: FormSection[];
  units: Unit[];
  errors: Record<string, string>;
  onChange: (sections: FormSection[]) => void;
}

function move<T>(list: T[], index: number, by: number): T[] {
  const target = index + by;
  if (target < 0 || target >= list.length) return list;
  const copy = list.slice();
  const item = copy[index];
  copy[index] = copy[target];
  copy[target] = item;
  return copy;
}

function FieldError({ message }: { message?: string }) {
  return message ? <span className="fielderror">{message}</span> : null;
}

export default function IngredientsEditor({ sections, units, errors, onChange }: Props) {
  const setSection = (index: number, section: FormSection) => {
    const copy = sections.slice();
    copy[index] = section;
    onChange(copy);
  };

  const setIngredient = (s: number, i: number, field: keyof FormIngredient, value: string) => {
    const section = sections[s];
    const ingredients = section.ingredients.slice();
    ingredients[i] = { ...ingredients[i], [field]: value };
    setSection(s, { ...section, ingredients });
  };

  const removeSection = (s: number) => {
    const section = sections[s];
    const used = section.ingredients.some((i) => i.name.trim() !== "");
    if (used && !window.confirm("Remove the section \"" + (section.title || "without a name") + "\" with its ingredients?")) return;
    const copy = sections.filter((_, n) => n !== s);
    onChange(copy.length ? copy : [emptySection()]);
  };

  const many = sections.length > 1;

  return (
    <div>
      {sections.map((section, s) => (
        <div key={section.key} className="secedit">
          <div className="secedit__head">
            <input className="input secedit__title" value={section.title}
              placeholder={many ? "Section name, e.g. Ciasto" : "Section name (optional), e.g. Ciasto"}
              onChange={(e) => setSection(s, { ...section, title: e.target.value })} />
            {many && (
              <span className="rowtools">
                <button type="button" className="iconbtn" aria-label="Move section up" onClick={() => onChange(move(sections, s, -1))}>↑</button>
                <button type="button" className="iconbtn" aria-label="Move section down" onClick={() => onChange(move(sections, s, 1))}>↓</button>
                <button type="button" className="iconbtn" aria-label="Remove section" onClick={() => removeSection(s)}>✕</button>
              </span>
            )}
          </div>
          <FieldError message={errors[section.key + ".title"]} />

          {section.ingredients.map((ing, i) => (
            <div key={ing.key} className="ingedit">
              <div className="ingedit__line">
                <input className="input ingedit__name" value={ing.name} placeholder="Ingredient, e.g. mąka"
                  onChange={(e) => setIngredient(s, i, "name", e.target.value)} />
                <span className="rowtools">
                  <button type="button" className="iconbtn" aria-label="Move up"
                    onClick={() => setSection(s, { ...section, ingredients: move(section.ingredients, i, -1) })}>↑</button>
                  <button type="button" className="iconbtn" aria-label="Move down"
                    onClick={() => setSection(s, { ...section, ingredients: move(section.ingredients, i, 1) })}>↓</button>
                  <button type="button" className="iconbtn" aria-label="Remove"
                    onClick={() => setSection(s, { ...section, ingredients: section.ingredients.filter((_, n) => n !== i) })}>✕</button>
                </span>
              </div>
              <FieldError message={errors[ing.key + ".name"]} />
              <div className="ingedit__line">
                <input className="input ingedit__qty" value={ing.quantity} placeholder="Qty" inputMode="decimal"
                  onChange={(e) => setIngredient(s, i, "quantity", e.target.value)} />
                <span className="ingedit__dash">–</span>
                <input className="input ingedit__qty" value={ing.quantity_max} placeholder="to" inputMode="decimal"
                  onChange={(e) => setIngredient(s, i, "quantity_max", e.target.value)} />
                <select className="input ingedit__unit" value={ing.unit}
                  onChange={(e) => setIngredient(s, i, "unit", e.target.value)}>
                  <option value="">unit</option>
                  {units.map((u) => <option key={u.code} value={u.code}>{u.one}</option>)}
                </select>
              </div>
              <FieldError message={errors[ing.key + ".quantity"] || errors[ing.key + ".quantity_max"] || errors[ing.key + ".unit"]} />
              <div className="ingedit__line">
                <input className="input ingedit__half" value={ing.amount_text} placeholder="or in words, e.g. na oko"
                  onChange={(e) => setIngredient(s, i, "amount_text", e.target.value)} />
                <input className="input ingedit__half" value={ing.note} placeholder="note, e.g. posiekana"
                  onChange={(e) => setIngredient(s, i, "note", e.target.value)} />
              </div>
              <FieldError message={errors[ing.key + ".amount_text"] || errors[ing.key + ".note"]} />
            </div>
          ))}

          <button type="button" className="linkbtn"
            onClick={() => setSection(s, { ...section, ingredients: section.ingredients.concat([emptyIngredient()]) })}>
            + Add ingredient
          </button>
        </div>
      ))}
      <button type="button" className="btn btn--small btn--ghost" onClick={() => onChange(sections.concat([emptySection()]))}>
        + Add section
      </button>
    </div>
  );
}
