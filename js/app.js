(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const words = ({
    it: {open: "Apri menu", close: "Chiudi menu", show: "Mostra "},
    en: {open: "Open menu", close: "Close menu", show: "Show "},
    fr: {open: "Ouvrir le menu", close: "Fermer le menu", show: "Afficher "},
    de: {open: "Menü öffnen", close: "Menü schließen", show: "Anzeigen: "},
    es: {open: "Abrir menú", close: "Cerrar menú", show: "Mostrar "},
    pt: {open: "Abrir menu", close: "Fechar menu", show: "Mostrar "}
  })[document.documentElement.lang] || {open: "Open menu", close: "Close menu", show: "Show "};

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const menu = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav-links");
  const closeMenu = () => {
    nav.classList.remove("menu-open");
    menu.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-label", words.open);
  };
  menu.addEventListener("click", () => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    nav.classList.toggle("menu-open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? words.close : words.open);
  });
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      closeMenu();
      menu.focus();
    }
  });

  // App selezionata: aggiorna le schede, le immagini e le indicazioni accessibili.
  const names = Object.fromEntries([...document.querySelectorAll(".app-card[data-app]")].map(card =>
    [card.dataset.app, card.querySelector(".app-heading strong").textContent.trim()]
  ));
  const stage = document.querySelector("#stage");
  const title = document.querySelector("#stage-title");
  const selectApp = (id) => {
    if (!Object.hasOwn(names, id) || stage.dataset.active === id) return;
    stage.dataset.active = id;
    title.textContent = names[id];
    if (!reducedMotion.matches && typeof title.animate === "function") {
      title.getAnimations?.().forEach(animation => animation.cancel());
      title.animate([
        { opacity: 0.55, transform: "translateY(5px)" },
        { opacity: 1, transform: "translateY(0)" }
      ], { duration: 380, easing: "cubic-bezier(.22, 1, .36, 1)" });
    }
    document.querySelectorAll("[data-app]").forEach(card => card.classList.toggle("active", card.dataset.app === id));
    document.querySelectorAll("button[data-select]").forEach(button => {
      const current = button.dataset.select === id;
      button.setAttribute("aria-pressed", String(current));
      button.classList.toggle("active", current);
    });
    document.querySelectorAll("[data-screen]").forEach(img => {
      const current = img.dataset.screen === id;
      img.classList.toggle("active", current);
      img.setAttribute("aria-hidden", String(!current));
    });
  };
  document.querySelectorAll("[data-select]").forEach(control => {
    control.addEventListener("click", () => {
      selectApp(control.dataset.select);
      // Su mobile, dopo una selezione esplicita, mostra subito l'anteprima.
      if (control.classList.contains("app-select") && window.matchMedia("(max-width:700px)").matches) {
        stage.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
      }
    });
  });
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  document.querySelectorAll("[data-app]").forEach(card => card.addEventListener("pointerenter", () => {
    if (finePointer.matches) selectApp(card.dataset.app);
  }));

  // Animazione delle sezioni al primo ingresso nel viewport.
  const reveals = [...document.querySelectorAll(".reveal")];
  if ("IntersectionObserver" in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: "0px 0px 20px 0px" });
    reveals.forEach(el => observer.observe(el));
  } else {
    reveals.forEach(el => el.classList.add("visible"));
  }

  // Movimento sfalsato degli smartphone: lo scroll apre il gruppo e raddrizza
  // gradualmente i laterali. Su mobile e con movimento ridotto resta statico.
  const phones = document.querySelector(".phones");
  const hero = document.querySelector(".hero-visual");
  const left = phones.querySelector(".left-phone");
  const center = phones.querySelector(".center-phone");
  const right = phones.querySelector(".right-phone");
  let pending = false;
  function updateParallax() {
    pending = false;
    const rect = hero.getBoundingClientRect();
    const desktop = window.innerWidth > 900;
    const active = desktop && !reducedMotion.matches && rect.bottom > 0 && rect.top < window.innerHeight;
    const progress = active ? Math.min(1, Math.max(0, (window.innerHeight * .74 - rect.top) / (rect.height * .8))) : 0;
    for (const [phone, direction] of [[left,-1],[right,1]]) {
      if (!phone) continue;
      phone.style.setProperty("--lift", (-13 * progress).toFixed(2) + "px");
      phone.style.setProperty("--shift", (direction * 17 * progress).toFixed(2) + "px");
      phone.style.setProperty("--turn", (2.5 * progress).toFixed(2) + "deg");
    }
    center?.style.setProperty("--lift", (-25 * progress).toFixed(2) + "px");
  }
  window.addEventListener("scroll", () => {
    if (!pending) { pending = true; requestAnimationFrame(updateParallax); }
  }, { passive: true });
  window.addEventListener("resize", updateParallax);
  reducedMotion.addEventListener?.("change", updateParallax);
  updateParallax();

  // Carousel nativo: il browser gestisce il gesto e lo snap; i pallini
  // sono generati dalle schede esistenti, anche quando si aggiunge una app.
  const carouselMedia = window.matchMedia("(max-width:900px)");
  const mobileMedia = window.matchMedia("(max-width:700px)");
  const carouselControls = document.querySelector(".hero-carousel-controls");
  const carouselDots = document.querySelector(".hero-indicators");
  const slides = [...phones.querySelectorAll(".phone-col")];
  let positions = [];
  let carouselFrame = 0;
  let activeDot = 0;
  function refreshDots() {
    carouselControls.hidden = !carouselMedia.matches || slides.length < 2;
    if (carouselControls.hidden) return;
    const max = phones.scrollWidth - phones.clientWidth;
    const box = phones.getBoundingClientRect();
    const inset = parseFloat(getComputedStyle(phones).paddingLeft);
    positions = [];
    slides.forEach(slide => {
      const slideBox = slide.getBoundingClientRect();
      const raw = mobileMedia.matches
        ? slideBox.left + slideBox.width / 2 - box.left - box.width / 2 + phones.scrollLeft
        : slideBox.left - box.left - inset + phones.scrollLeft;
      const offset = Math.max(0, Math.min(max, raw));
      if (positions.some(item => Math.abs(item.offset - offset) < 3)) return;
      const name = slide.querySelector("h2").textContent.trim();
      positions.push({ offset, name });
    });
    carouselControls.hidden = positions.length < 2;
    carouselDots.replaceChildren(...positions.map((position, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", words.show + position.name);
      button.setAttribute("aria-controls", "hero-phones");
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => goToDot(index));
      return button;
    }));
    syncDots();
  }
  function syncDots() {
    carouselFrame = 0;
    if (!positions.length || carouselControls.hidden) return;
    activeDot = positions.reduce((best, item, i) =>
      Math.abs(item.offset - phones.scrollLeft) < Math.abs(positions[best].offset - phones.scrollLeft) ? i : best, 0);
    [...carouselDots.children].forEach((button, i) => button.setAttribute("aria-pressed", String(i === activeDot)));
  }
  function goToDot(index) {
    const position = positions[Math.max(0, Math.min(positions.length - 1, index))];
    if (position) phones.scrollTo({ left: position.offset, behavior: reducedMotion.matches ? "auto" : "smooth" });
  }
  phones.addEventListener("scroll", () => {
    if (!carouselFrame) carouselFrame = requestAnimationFrame(syncDots);
  }, { passive: true });
  phones.addEventListener("keydown", event => {
    if (carouselControls.hidden || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    goToDot(event.key === "Home" ? 0 : event.key === "End" ? positions.length - 1 : activeDot + (event.key === "ArrowRight" ? 1 : -1));
  });
  window.addEventListener("resize", refreshDots);
  window.addEventListener("load", refreshDots, { once: true });
  refreshDots();

  // Anche l'anteprima grande risponde allo swipe, senza ostacolare
  // lo scorrimento verticale della pagina o il pinch-to-zoom.
  const stagePhone = document.querySelector(".stage-phone");
  const screenIds = [...stagePhone.querySelectorAll("[data-screen]")].map(img => img.dataset.screen);
  let touchStart = null;
  stagePhone.addEventListener("touchstart", event => {
    touchStart = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  }, { passive: true });
  stagePhone.addEventListener("touchmove", event => {
    if (event.touches.length !== 1) touchStart = null;
  }, { passive: true });
  stagePhone.addEventListener("touchcancel", () => { touchStart = null; }, { passive: true });
  stagePhone.addEventListener("touchend", event => {
    if (!touchStart || event.touches.length) { touchStart = null; return; }
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    const current = screenIds.indexOf(stage.dataset.active);
    const next = current + (dx < 0 ? 1 : -1);
    if (screenIds[next]) selectApp(screenIds[next]);
  }, { passive: true });

  // I collegamenti "App Store · In arrivo" aprono la FAQ corrispondente.
  const ios = document.getElementById("ios");
  function openIosFaq() {
    if (location.hash === "#ios") ios.open = true;
  }
  document.querySelectorAll('a[href="#ios"]').forEach(link => link.addEventListener("click", () => { ios.open = true; }));
  window.addEventListener("hashchange", openIosFaq);
  openIosFaq();
})();
