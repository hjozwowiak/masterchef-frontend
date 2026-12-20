import { useState } from "react";
import { Category } from "../api";

interface Props {
  categories: Category[];
  selectedIds: number[];
  newNames: string[];
  error?: string;
  onChange: (selectedIds: number[], newNames: string[]) => void;
}

/** Existing categories as toggles, plus new names that are created when the recipe is saved. */
export default function CategoryPicker({ categories, selectedIds, newNames, error, onChange }: Props) {
  const [name, setName] = useState("");

  const add = () => {
    const clean = name.replace(/\s+/g, " ").trim();
    setName("");
    if (!clean) return;
    const existing = categories.filter((c) => c.name.toLowerCase() === clean.toLowerCase())[0];
    if (existing) {
      if (selectedIds.indexOf(existing.id) < 0) onChange(selectedIds.concat([existing.id]), newNames);
    } else if (!newNames.some((n) => n.toLowerCase() === clean.toLowerCase())) {
      onChange(selectedIds, newNames.concat([clean]));
    }
  };

  const toggle = (id: number) => {
    const on = selectedIds.indexOf(id) >= 0;
    onChange(on ? selectedIds.filter((x) => x !== id) : selectedIds.concat([id]), newNames);
  };

  return (
    <div>
      <div className="chips chips--wrap">
        {categories.map((c) => (
          <button key={c.id} type="button" className={"chip" + (selectedIds.indexOf(c.id) >= 0 ? " chip--on" : "")}
            onClick={() => toggle(c.id)}>
            {c.name}
          </button>
        ))}
        {newNames.map((n) => (
          <button key={"new-" + n} type="button" className="chip chip--on" title="Remove"
            onClick={() => onChange(selectedIds, newNames.filter((x) => x !== n))}>
            {n} ✕
          </button>
        ))}
      </div>
      <div className="inline">
        <input className="input inline__grow" value={name} placeholder="New category, e.g. Zupy"
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }} />
        <button type="button" className="btn btn--small btn--ghost inline__btn" onClick={add}>Add</button>
      </div>
      {error && <span className="fielderror">{error}</span>}
    </div>
  );
}
