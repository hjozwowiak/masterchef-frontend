// XMLHttpRequest instead of fetch: the stock Android 4.4 browser has no fetch.

export interface Health {
  status: string;
}

export interface Unit {
  code: string;
  one: string;
  few: string;
  many: string;
  fraction: string;
}

export interface Category {
  id: number;
  name: string;
}

export interface CategoryWithCount extends Category {
  recipes_count: number;
}

export interface Photo {
  id: number;
  caption: string | null;
  markdown: string;
  urls: { thumb: string; medium: string; large: string };
}

export interface Ingredient {
  name: string;
  quantity: number | null;
  quantity_max: number | null;
  unit: string | null;
  amount_text: string | null;
  note: string | null;
  amount_label: string | null;
}

export interface IngredientSection {
  title: string | null;
  ingredients: Ingredient[];
}

export interface RecipeSummary {
  id: number;
  title: string;
  description: string | null;
  servings: number | null;
  total_minutes: number | null;
  categories: Category[];
  thumb_url: string | null;
  updated_at: string;
}

export interface Recipe extends RecipeSummary {
  prep_minutes: number | null;
  cook_minutes: number | null;
  source: string | null;
  cover_photo: Photo | null;
  ingredient_sections: IngredientSection[];
  instructions_md: string;
  instructions_html: string;
  photos: Photo[];
  created_at: string;
}

/** What the editor sends. Amounts are strings so "1,5" reaches the server as typed. */
export interface RecipeInput {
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
  /** Set when the recipe comes from an import's draft; marks the import as saved. */
  import_id?: number;
  ingredient_sections: {
    title: string;
    ingredients: {
      name: string;
      quantity: string;
      quantity_max: string;
      unit: string;
      amount_text: string;
      note: string;
    }[];
  }[];
}

/** The recipe the AI made from an import, in the editor's fields. */
export interface RecipeDraft {
  title: string;
  description: string | null;
  servings: number | null;
  prep_minutes: number | null;
  cook_minutes: number | null;
  source: string | null;
  instructions_md: string;
  category_ids: number[];
  category_names: string[];
  ingredient_sections: {
    title: string | null;
    ingredients: {
      name: string;
      quantity: number | null;
      quantity_max: number | null;
      unit: string | null;
      amount_text: string | null;
      note: string | null;
    }[];
  }[];
  photo_ids: number[];
}

export type ImportStatus = "queued" | "transcribing" | "extracting" | "ready" | "failed" | "saved";

export interface RecipeImport {
  id: number;
  status: ImportStatus;
  text_input: string | null;
  audio: { filename: string; byte_size: number } | null;
  photos: Photo[];
  transcript: string | null;
  draft: RecipeDraft | null;
  error: string | null;
  /** While processing: the AI Hub job's state ("queued" or "running") and place in its queue. */
  ai_job_status: string | null;
  ai_queue_position: number | null;
  recipe_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface ImportInput {
  text: string;
  audio: Blob | null;
  audioName: string;
  photos: File[];
}

/** A failed request. `errors` holds the field errors of a 422 answer. */
export class ApiError extends Error {
  errors: Record<string, string[]>;

  constructor(message: string, errors?: Record<string, string[]>) {
    super(message);
    this.errors = errors || {};
  }
}

function handle<T>(xhr: XMLHttpRequest, resolve: (value: T) => void, reject: (error: ApiError) => void) {
  let data: any = null;
  try {
    data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
  } catch (e) {
    // not JSON
  }
  if (xhr.status >= 200 && xhr.status < 300) {
    resolve(data as T);
  } else if (data && data.errors) {
    reject(new ApiError("Please correct the marked fields.", data.errors));
  } else {
    reject(new ApiError((data && data.error) || "Request failed (" + xhr.status + ")"));
  }
}

function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, "/api" + path);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.onload = () => handle(xhr, resolve, reject);
    xhr.onerror = () => reject(new ApiError("Server not reachable"));
    xhr.send(body === undefined ? null : JSON.stringify(body));
  });
}

/** Sends a multipart form; `onProgress` gets 0–100. */
function upload<T>(path: string, form: FormData, onProgress?: (percent: number) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api" + path);
    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      };
    }
    xhr.onload = () => handle(xhr, resolve, reject);
    xhr.onerror = () => reject(new ApiError("Server not reachable"));
    xhr.send(form);
  });
}

function uploadPhoto(file: File, caption: string, onProgress?: (percent: number) => void): Promise<Photo> {
  const form = new FormData();
  form.append("file", file);
  form.append("caption", caption);
  return upload<Photo>("/photos", form, onProgress);
}

function createImport(input: ImportInput, onProgress?: (percent: number) => void): Promise<RecipeImport> {
  const form = new FormData();
  form.append("text", input.text);
  if (input.audio) form.append("audio", input.audio, input.audioName);
  input.photos.forEach((photo) => form.append("photos[]", photo));
  return upload<RecipeImport>("/imports", form, onProgress);
}

export const api = {
  health: () => request<Health>("GET", "/health"),
  units: () => request<Unit[]>("GET", "/units"),
  preview: (text: string) => request<{ html: string }>("POST", "/markdown", { text }),

  categories: () => request<CategoryWithCount[]>("GET", "/categories"),
  createCategory: (name: string) => request<CategoryWithCount>("POST", "/categories", { name }),
  renameCategory: (id: number, name: string) => request<Category>("PATCH", "/categories/" + id, { name }),
  deleteCategory: (id: number) => request<null>("DELETE", "/categories/" + id),

  recipes: (categoryId: number | null, query: string) => {
    const params: string[] = [];
    if (categoryId) params.push("category_id=" + categoryId);
    if (query.trim()) params.push("q=" + encodeURIComponent(query.trim()));
    return request<RecipeSummary[]>("GET", "/recipes" + (params.length ? "?" + params.join("&") : ""));
  },
  recipe: (id: number) => request<Recipe>("GET", "/recipes/" + id),
  createRecipe: (input: RecipeInput) => request<Recipe>("POST", "/recipes", input),
  updateRecipe: (id: number, input: RecipeInput) => request<Recipe>("PATCH", "/recipes/" + id, input),
  deleteRecipe: (id: number) => request<null>("DELETE", "/recipes/" + id),

  uploadPhoto,

  imports: () => request<RecipeImport[]>("GET", "/imports"),
  import: (id: number) => request<RecipeImport>("GET", "/imports/" + id),
  createImport,
  retryImport: (id: number) => request<RecipeImport>("POST", "/imports/" + id + "/retry"),
  deleteImport: (id: number) => request<null>("DELETE", "/imports/" + id),
};
