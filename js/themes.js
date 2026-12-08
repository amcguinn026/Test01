// Theme switcher for trying out colour and font themes.
// Pick a theme in the panel, or link to one with ?theme=azulejo.
// The choice is remembered in this browser.

(function () {
  const THEMES = [
    { id: "forest", name: "Forest", fonts: "Space Grotesk · Inter", colors: ["#16241e", "#355c49", "#c9a06a", "#f5f0e8"] },
    { id: "mediterraneo", name: "Mediterráneo", fonts: "Fraunces · DM Sans", colors: ["#1b2838", "#c4553a", "#e8a87c", "#f7efe6"] },
    { id: "azulejo", name: "Azulejo", fonts: "DM Serif Display · DM Sans", colors: ["#0c2350", "#1f4fa3", "#f2b632", "#f3f6fb"] },
    { id: "azafran", name: "Azafrán", fonts: "Bricolage Grotesque · Manrope", colors: ["#1c1c1c", "#f2b632", "#a06d00", "#fbf6ea"] },
    { id: "medianoche", name: "Medianoche (dark)", fonts: "Sora · Inter", colors: ["#0a0e17", "#171e2e", "#ff7a59", "#e8ecf4"] },
    { id: "olivo", name: "Olivo", fonts: "Instrument Serif · Instrument Sans", colors: ["#2e3620", "#4b5a2f", "#b5893b", "#f3f1ea"] },
  ];
  const KEY = "spain-forms-theme";
  const ids = THEMES.map((t) => t.id);

  function apply(id) {
    if (!ids.includes(id)) id = "forest";
    document.documentElement.dataset.theme = id;
    localStorage.setItem(KEY, id);
    document.querySelectorAll(".theme-picker [data-theme-id]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.themeId === id))
    );
  }

  // Apply before the page paints, to avoid a flash of the default theme.
  const fromUrl = new URLSearchParams(location.search).get("theme");
  apply(fromUrl || localStorage.getItem(KEY) || "forest");

  function buildPicker() {
    const panel = document.createElement("aside");
    panel.className = "theme-picker collapsed";
    panel.setAttribute("aria-label", "Theme preview");
    panel.innerHTML = `
      <button type="button" class="toggle" aria-expanded="false">Try a theme</button>
      <ul>${THEMES.map((t) => `
        <li><button type="button" data-theme-id="${t.id}">
          <span class="swatches">${t.colors.map((c) => `<span style="background:${c}"></span>`).join("")}</span>
          <span>${t.name}<small>${t.fonts}</small></span>
        </button></li>`).join("")}
      </ul>`;
    panel.addEventListener("click", (e) => {
      if (e.target.closest(".toggle")) {
        const open = panel.classList.toggle("collapsed") === false;
        panel.querySelector(".toggle").setAttribute("aria-expanded", String(open));
        return;
      }
      const b = e.target.closest("[data-theme-id]");
      if (b) apply(b.dataset.themeId);
    });
    document.body.appendChild(panel);
    apply(document.documentElement.dataset.theme);
  }

  document.addEventListener("DOMContentLoaded", buildPicker);
})();
