(() => {
  "use strict";
  const menu = document.querySelector(".language-menu");
  if (!menu) return;
  const key = "fb-site-language";
  function save(value) { try { localStorage.setItem(key, value); } catch (_) {} }
  function load() { try { return localStorage.getItem(key); } catch (_) { return null; } }
  menu.querySelectorAll("a[hreflang]").forEach(link => {
    link.addEventListener("click", () => save(link.hreflang));
  });
  document.addEventListener("click", ev => { if (!menu.contains(ev.target)) menu.open = false; });
  document.addEventListener("keydown", ev => {
    if (ev.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); }
  });
  // Suggest the visitor's language on the root homepage, without redirecting
  // crawlers, shared links or users who explicitly chose a language.
  if (!["/", "/index.html"].includes(location.pathname) || location.hash) return;
  const available = ["it", "en", "fr", "de", "es", "pt"];
  const preference = load();
  const detected = (navigator.languages || [navigator.language])
    .map(x => String(x).toLowerCase().split("-")[0]).find(x => available.includes(x));
  const language = available.includes(preference) ? preference : detected;
  if (!language || language === "it") return;
  const texts = {
    en: ["Read this site in English", "Continue in Italian"],
    fr: ["Voir le site en français", "Continuer en italien"],
    de: ["Website auf Deutsch lesen", "Auf Italienisch bleiben"],
    es: ["Ver el sitio en español", "Continuar en italiano"],
    pt: ["Ver o site em português", "Continuar em italiano"]
  };
  const labels = texts[language];
  if (!labels) return;
  const notice = document.createElement("aside");
  notice.className = "language-suggestion container";
  notice.lang = language;
  const choose = document.createElement("a");
  choose.href = "/" + language + "/";
  choose.className = "button button-light";
  choose.textContent = labels[0];
  choose.addEventListener("click", () => save(language));
  const dismiss = document.createElement("button");
  dismiss.type = "button";
  dismiss.textContent = labels[1];
  dismiss.addEventListener("click", () => { save("it"); notice.remove(); });
  notice.append(choose, dismiss);
  document.querySelector("header.site-header").after(notice);
})();
