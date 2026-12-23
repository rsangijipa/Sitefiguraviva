/**
 * Aplica o tema salvo antes da primeira pintura. Vai inline no <head>: com
 * next/script, o nonce só existe no servidor e a hidratação acusa diferença.
 * Nas rotas com nonce, o CSP libera este texto pelo hash; um teste confere que
 * os dois continuam iguais.
 */
export const THEME_INIT_SCRIPT = `try {
  const saved = localStorage.getItem("theme");
  const dark = saved === "dark" || (saved === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.dataset.theme = dark ? "dark" : "light";
  root.style.colorScheme = root.dataset.theme;
} catch { /* Server default when storage is unavailable. */ }`;
export const THEME_INIT_HASH =
  "sha256-MYk/jJcB4CyixjqIITeKLHd0PeqLUpklr8K/39IIOWI=";
