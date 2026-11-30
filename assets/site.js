(() => {
  const themes = ["light", "paper", "dark"];
  const toggle = document.querySelector(".theme-toggle");
  function updateTheme() {
    const current = document.documentElement.dataset.theme;
    const label = current[0].toUpperCase() + current.slice(1);
    toggle.querySelector(".theme-label").textContent = label;
    toggle.setAttribute("aria-label", `Theme: ${label}. Switch to ${themes[(themes.indexOf(current) + 1) % 3]} theme`);
    document.querySelector('meta[name="theme-color"]').content = { light: "#ffffff", paper: "#f7f3e8", dark: "#1b1c1a" }[current];
  }
  if (toggle) {
    toggle.hidden = false;
    updateTheme();
    toggle.addEventListener("click", () => {
      const next = themes[(themes.indexOf(document.documentElement.dataset.theme) + 1) % 3];
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("ekhiyami-theme", next); } catch {}
      updateTheme();
    });
  }
  document.addEventListener("keydown", event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      const field = document.querySelector("#search-input");
      if (field) field.focus();
      else location.href = "/search/";
    }
  });
  const form = document.querySelector("#search-form");
  if (!form) return;
  const input = document.querySelector("#search-input");
  const status = document.querySelector("#search-status");
  const results = document.querySelector("#search-results");
  const index = JSON.parse(document.querySelector("#search-data").textContent);
  const normalize = text => text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

  function render() {
    const query = input.value.trim();
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    results.replaceChildren();
    if (!terms.length) {
      status.textContent = "Search articles, projects, and pages.";
      return;
    }
    const matches = index.map(item => {
      const haystack = normalize(`${item.title} ${item.description} ${item.topic} ${item.text}`);
      const score = terms.every(term => haystack.includes(term))
        ? 1 + terms.reduce((sum, term) => sum + (normalize(item.title).includes(term) ? 5 : 0), 0) : 0;
      return { ...item, score };
    }).filter(item => item.score).sort((a, b) => b.score - a.score);
    status.textContent = `${matches.length} result${matches.length === 1 ? "" : "s"} for “${query}”`;
    if (!matches.length) {
      const li = document.createElement("li");
      li.className = "no-results";
      li.textContent = "No matches yet. Try “Amazon Q”, “migration”, or “mentoring”.";
      results.append(li);
      return;
    }
    for (const item of matches) {
      const li = document.createElement("li");
      const content = document.createElement("div");
      content.className = "entry-content";
      const kind = document.createElement("div");
      kind.className = "result-kind";
      kind.textContent = item.topic || "Page";
      const h3 = document.createElement("h3");
      const link = document.createElement("a");
      link.href = item.url;
      link.textContent = item.title;
      const p = document.createElement("p");
      p.textContent = item.description;
      h3.append(link);
      content.append(kind, h3, p);
      li.append(content);
      results.append(li);
    }
  }
  input.value = new URLSearchParams(location.search).get("q") || "";
  input.addEventListener("input", render);
  form.addEventListener("submit", event => {
    event.preventDefault();
    const url = new URL(location.href);
    if (input.value.trim()) url.searchParams.set("q", input.value.trim());
    else url.searchParams.delete("q");
    history.replaceState({}, "", url);
    render();
  });
  form.addEventListener("reset", () => {
    input.value = "";
    const url = new URL(location.href);
    url.searchParams.delete("q");
    history.replaceState({}, "", url);
    render();
    input.focus();
  });
  render();
})();
