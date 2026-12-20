import { useEffect, useState } from "react";

// Hash routes (#/recipes/12), so the browser's back button works and no server setup is
// needed for deep links.
export type Route =
  | { page: "list" }
  | { page: "recipe"; id: number }
  | { page: "edit"; id: number | null; importId?: number }
  | { page: "imports" }
  | { page: "import"; id: number }
  | { page: "categories" }
  | { page: "settings" };

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter((p) => p !== "");
  const id = parseInt(parts[1], 10);

  if (parts[0] === "recipes" && parts[1] === "new") return { page: "edit", id: null };
  if (parts[0] === "recipes" && !isNaN(id)) return parts[2] === "edit" ? { page: "edit", id } : { page: "recipe", id };
  // #/imports/5/edit: a new recipe from the draft of import 5
  if (parts[0] === "imports" && !isNaN(id)) {
    return parts[2] === "edit" ? { page: "edit", id: null, importId: id } : { page: "import", id };
  }
  if (parts[0] === "imports") return { page: "imports" };
  if (parts[0] === "categories") return { page: "categories" };
  if (parts[0] === "settings") return { page: "settings" };
  return { page: "list" };
}

export function navigate(path: string): void {
  window.location.hash = path;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(parseRoute(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return route;
}
