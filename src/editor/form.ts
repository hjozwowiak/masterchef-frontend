import { Recipe, RecipeDraft, RecipeInput } from "../api";
import { numberToInput } from "../format";

// The editor's state. Every section and ingredient has a local key, so React keeps inputs
// in place when rows move, and server errors can be shown at the right row even though
// empty rows are dropped before saving.

export interface FormIngredient {
  key: string;
  name: string;
  quantity: string;
  quantity_max: string;
  unit: string;
  amount_text: string;
  note: string;
}

export interface FormSection {
  key: string;
  title: string;
  ingredients: FormIngredient[];
}

export interface RecipeForm {
  title: string;
  description: string;
  servings: string;
  prep_minutes: string;
  cook_minutes: string;
  source: string;
  instructions_md: string;
  cover_photo_id: number | null;
  category_ids: number[];
  category_names: string[];
  sections: FormSection[];
}

let counter = 0;
export function newKey(): string {
  counter += 1;
  return "k" + counter;
}

export function emptyIngredient(): FormIngredient {
  return { key: newKey(), name: "", quantity: "", quantity_max: "", unit: "", amount_text: "", note: "" };
}

export function emptySection(): FormSection {
  return { key: newKey(), title: "", ingredients: [emptyIngredient(), emptyIngredient(), emptyIngredient()] };
}

export function emptyForm(): RecipeForm {
  return {
    title: "",
    description: "",
    servings: "",
    prep_minutes: "",
    cook_minutes: "",
    source: "",
    instructions_md: "",
    cover_photo_id: null,
    category_ids: [],
    category_names: [],
    sections: [emptySection()],
  };
}

function text(value: string | number | null): string {
  return value === null ? "" : String(value);
}

export function formFromRecipe(r: Recipe): RecipeForm {
  return {
    title: r.title,
    description: text(r.description),
    servings: text(r.servings),
    prep_minutes: text(r.prep_minutes),
    cook_minutes: text(r.cook_minutes),
    source: text(r.source),
    instructions_md: r.instructions_md,
    cover_photo_id: r.cover_photo ? r.cover_photo.id : null,
    category_ids: r.categories.map((c) => c.id),
    category_names: [],
    sections: r.ingredient_sections.length
      ? r.ingredient_sections.map((s) => ({
          key: newKey(),
          title: text(s.title),
          ingredients: s.ingredients.map((i) => ({
            key: newKey(),
            name: i.name,
            quantity: numberToInput(i.quantity),
            quantity_max: numberToInput(i.quantity_max),
            unit: text(i.unit),
            amount_text: text(i.amount_text),
            note: text(i.note),
          })),
        }))
      : [emptySection()],
  };
}

/** A new recipe filled in from an import's draft; one empty row is added to each section. */
export function formFromDraft(d: RecipeDraft): RecipeForm {
  return {
    title: d.title,
    description: text(d.description),
    servings: text(d.servings),
    prep_minutes: text(d.prep_minutes),
    cook_minutes: text(d.cook_minutes),
    source: text(d.source),
    instructions_md: d.instructions_md,
    cover_photo_id: null,
    category_ids: d.category_ids,
    category_names: d.category_names,
    sections: d.ingredient_sections.length
      ? d.ingredient_sections.map((s) => ({
          key: newKey(),
          title: text(s.title),
          ingredients: s.ingredients
            .map((i) => ({
              key: newKey(),
              name: i.name,
              quantity: numberToInput(i.quantity),
              quantity_max: numberToInput(i.quantity_max),
              unit: text(i.unit),
              amount_text: text(i.amount_text),
              note: text(i.note),
            }))
            .concat([emptyIngredient()]),
        }))
      : [emptySection()],
  };
}

function isBlank(i: FormIngredient): boolean {
  return [i.name, i.quantity, i.quantity_max, i.unit, i.amount_text, i.note].every((v) => v.trim() === "");
}

/**
 * The request body, without empty rows and sections. `keys` gives, for each server error
 * prefix such as "ingredient_sections[0].ingredients[1]", the form key of that row.
 */
export function toInput(form: RecipeForm): { input: RecipeInput; keys: Record<string, string> } {
  const keys: Record<string, string> = {};
  const sections: RecipeInput["ingredient_sections"] = [];

  form.sections.forEach((section) => {
    const ingredients = section.ingredients.filter((i) => !isBlank(i));
    if (ingredients.length === 0 && section.title.trim() === "") return;

    const s = sections.length;
    keys["ingredient_sections[" + s + "]"] = section.key;
    ingredients.forEach((i, n) => {
      keys["ingredient_sections[" + s + "].ingredients[" + n + "]"] = i.key;
    });
    sections.push({
      title: section.title,
      ingredients: ingredients.map((i) => ({
        name: i.name,
        quantity: i.quantity,
        quantity_max: i.quantity_max,
        unit: i.unit,
        amount_text: i.amount_text,
        note: i.note,
      })),
    });
  });

  return {
    input: {
      title: form.title,
      description: form.description,
      servings: form.servings,
      prep_minutes: form.prep_minutes,
      cook_minutes: form.cook_minutes,
      source: form.source,
      instructions_md: form.instructions_md,
      cover_photo_id: form.cover_photo_id,
      category_ids: form.category_ids,
      category_names: form.category_names,
      ingredient_sections: sections,
    },
    keys,
  };
}

/**
 * Server errors keyed for the form: "title", "<row key>.unit", "<section key>.title".
 * Errors for nested rows arrive as "ingredient_sections[0].ingredients[1].unit".
 */
export function mapErrors(errors: Record<string, string[]>, keys: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {};
  Object.keys(errors).forEach((field) => {
    const message = errors[field].join(", ");
    const match = /^(.*\])\.([a-z_]+)$/.exec(field);
    if (match && keys[match[1]]) {
      result[keys[match[1]] + "." + match[2]] = message;
    } else {
      result[field] = message;
    }
  });
  return result;
}
