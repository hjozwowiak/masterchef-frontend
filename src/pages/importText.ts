import { ImportStatus, RecipeImport } from "../api";

const STATUS: Record<ImportStatus, string> = {
  queued: "Waiting",
  transcribing: "Listening",
  extracting: "Reading",
  ready: "Draft ready",
  failed: "Failed",
  saved: "Saved",
};

export function statusLabel(status: ImportStatus): string {
  return STATUS[status];
}

/** A short name for an import: its draft title, the start of its text, or what it holds. */
export function importLabel(imp: RecipeImport): string {
  if (imp.draft) return imp.draft.title;
  if (imp.text_input) return imp.text_input.length > 50 ? imp.text_input.slice(0, 50) + "…" : imp.text_input;
  const parts: string[] = [];
  if (imp.audio) parts.push("Voice memo");
  if (imp.photos.length) parts.push(imp.photos.length === 1 ? "1 photo" : imp.photos.length + " photos");
  return parts.join(" + ") || "Import " + imp.id;
}
