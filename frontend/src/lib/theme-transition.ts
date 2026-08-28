type Theme = "light" | "dark";

function applyThemeClass(next: Theme) {
  document.documentElement.classList.toggle("dark", next === "dark");
  localStorage.setItem("theme", next);
}

/** Instant theme toggle — no circle wipe (avoids stuck view-transition layers). */
export function toggleThemeWithSpread(
  current: Theme,
  _event?: Pick<MouseEvent, "clientX" | "clientY"> | null,
): Theme {
  const next: Theme = current === "light" ? "dark" : "light";
  applyThemeClass(next);
  return next;
}
