/** 45 -> "45 min", 90 -> "1 h 30 min", 120 -> "2 h". */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return rest + " min";
  return rest === 0 ? hours + " h" : hours + " h " + rest + " min";
}

/** 1.5 -> "1,5" (the Polish decimal comma, as the user would type it). */
export function numberToInput(value: number | null): string {
  return value === null ? "" : String(value).replace(".", ",");
}
