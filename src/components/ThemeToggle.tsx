"use client";

/** Light/dark switch. The theme is the `light` class on <html>, remembered in localStorage ("insidrs-theme"). */
export function ThemeToggle() {
  function toggle() {
    const light = document.documentElement.classList.toggle("light");
    try {
      localStorage.setItem("insidrs-theme", light ? "light" : "dark");
    } catch {
      // Private mode: the theme still switches, it is just not remembered.
    }
  }
  return (
    <button type="button" className="mode" onClick={toggle} aria-label="Switch between light and dark mode">
      <span className="to-light">Light</span>
      <span className="to-dark">Dark</span>
    </button>
  );
}
