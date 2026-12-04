(() => {
  const container = document.querySelector(".giscus");
  if (!container) return;
  const status = document.querySelector("#comments-status");
  const section = document.querySelector("#comments");
  const origin = "https://giscus.app";
  let loaded = false;
  let ready = false;
  let timeout;
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const theme = () => {
    const name = ["light", "paper", "dark"].includes(document.documentElement.dataset.theme)
      ? document.documentElement.dataset.theme : "light";
    // HTTPS widget styles cannot depend on an unpublished local CSS URL.
    return local ? (name === "dark" ? "noborder_dark" : "noborder_light")
      : `${container.dataset.themeRoot}${name}.css`;
  };
  const syncTheme = () => {
    container.querySelector("iframe")?.contentWindow?.postMessage({
      giscus: { setConfig: { theme: theme() } }
    }, origin);
  };
  window.addEventListener("message", event => {
    const frame = container.querySelector("iframe");
    if (event.origin !== origin || event.source !== frame?.contentWindow) return;
    const data = event.data?.giscus;
    if (!data) return;
    if (data.error) {
      clearTimeout(timeout);
      // Giscus creates a discussion only after its first comment or reaction.
      if (typeof data.error === "string" && data.error.includes("Discussion not found")) {
        ready = true;
        status.hidden = true;
        return;
      }
      status.hidden = false;
      status.textContent = "Comments are unavailable right now. You can use the GitHub link below.";
      return;
    }
    if ("resizeHeight" in data || "discussion" in data) {
      clearTimeout(timeout);
      status.hidden = true;
      if (!ready) { ready = true; syncTheme(); }
    }
  });
  new MutationObserver(syncTheme).observe(document.documentElement, {
    attributes: true, attributeFilter: ["data-theme"]
  });
  function load() {
    if (loaded) return;
    loaded = true;
    status.textContent = "Loading comments…";
    const script = document.createElement("script");
    script.src = `${origin}/client.js`;
    script.async = true;
    script.crossOrigin = "anonymous";
    Object.assign(script.dataset, {
      repo: container.dataset.repo,
      repoId: container.dataset.repoId,
      category: container.dataset.category,
      categoryId: container.dataset.categoryId,
      mapping: "specific",
      // Local testing uses its own discussion, never an article's real thread.
      term: local ? `Local preview: ${container.dataset.term}` : container.dataset.term,
      strict: "1",
      reactionsEnabled: "1",
      emitMetadata: "1",
      inputPosition: "top",
      theme: theme(),
      lang: "en"
    });
    script.onerror = () => {
      clearTimeout(timeout);
      status.textContent = "Comments couldn’t load. You can use the GitHub link below.";
    };
    timeout = setTimeout(() => {
      if (!ready) status.textContent = "Comments are taking longer to load. You can use the GitHub link below.";
    }, 15000);
    container.append(script);
  }
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: "250px" });
    observer.observe(section);
  } else load();
})();
