// The accent (main) color of the app. Same palettes as the other apps in the suite; each app
// remembers its own choice (the browser keeps them separate per port). Adding a color is
// adding one line.
//
// The rules are written into a <style> element with plain color values instead of using CSS
// variables, because the stock Android 4.4 browser can't change variables at runtime.

export interface Accent {
  id: string;
  name: string;
  /** The title bar and filled buttons. */
  accent: string;
  /** Light tint for highlights. */
  soft: string;
  /** Dark text that sits on the tint. */
  text: string;
}

export const ACCENTS: Accent[] = [
  { id: "purple", name: "Purple", accent: "#6d4aff", soft: "#efeaff", text: "#4b2fd1" },
  { id: "blue", name: "Blue", accent: "#2563eb", soft: "#e8f0fe", text: "#1d4ed8" },
  { id: "teal", name: "Teal", accent: "#0d8f7d", soft: "#e2f6f2", text: "#0b6e61" },
  { id: "pink", name: "Pink", accent: "#d6336c", soft: "#fdebf2", text: "#a61e4d" },
  { id: "orange", name: "Orange", accent: "#d9480f", soft: "#fff0e6", text: "#a8380c" },
  { id: "slate", name: "Slate", accent: "#475569", soft: "#eef1f5", text: "#334155" },
];

const STORAGE_KEY = "accent";

function find(id: string | null): Accent {
  return ACCENTS.filter((a) => a.id === id)[0] || ACCENTS[0];
}

/** The saved choice (per device and app), or the first color. */
export function loadAccentId(): string {
  try {
    return find(localStorage.getItem(STORAGE_KEY)).id;
  } catch (e) {
    return ACCENTS[0].id;
  }
}

function rules(a: Accent): string {
  return [
    ".titlebar { background: " + a.accent + "; }",
    ".accent-soft { background: " + a.soft + "; color: " + a.text + "; }",
    ".btn { background: " + a.accent + "; }",
    ".btn--ghost { background: #fff; color: " + a.text + "; border-color: " + a.accent + "; }",
    ".tabs__item--on { color: " + a.accent + "; border-top-color: " + a.accent + "; }",
    ".chip--on { background: " + a.accent + "; border-color: " + a.accent + "; color: #fff; }",
    ".tag { background: " + a.soft + "; color: " + a.text + "; }",
    ".ing__amount { color: " + a.text + "; }",
    ".photostrip__item--cover { border-color: " + a.accent + "; }",
    ".card--hint { background: " + a.soft + "; border-color: " + a.soft + "; }",
    ".steps__item--now, .steps__item--done .steps__mark { color: " + a.text + "; }",
    ".badge--queued, .badge--transcribing, .badge--extracting, .badge--ready { background: " + a.soft + "; color: " + a.text + "; }",
    ".input:focus { border-color: " + a.accent + "; }",
    ".swatch--on { border-color: #1d1b2e; }",
  ].join("\n");
}

/** Applies the color to the whole app and remembers it on this device. */
export function applyAccent(id: string): void {
  const accent = find(id);
  let style = document.getElementById("accent-style");
  if (!style) {
    style = document.createElement("style");
    style.id = "accent-style";
    document.head.appendChild(style);
  }
  style.textContent = rules(accent);
  try {
    localStorage.setItem(STORAGE_KEY, accent.id);
  } catch (e) {
    // Private mode etc.: the color just isn't remembered.
  }
}
