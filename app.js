/* =========================================================================
   P6 en Obra — Lógica de página (ScrollCraft fluido + Hotmart + Auditoría F9)
   Scroll 100 % nativo sin pinning ni secuestro de desplazamiento.
   ========================================================================= */
(function () {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Aplicar configuración personalizable de Hotmart (config.js) */
  function applyHotmartConfig() {
    const cfg = window.P6_HOTMART_CONFIG;
    if (!cfg) return;

    const links = {
      "libro-checkout": cfg.libro && cfg.libro.urlCheckout,
      "ruta-cero-descarga": cfg.rutaCero && cfg.rutaCero.urlDescarga,
      "guia-01": cfg.guias && cfg.guias.guia01Url,
      "guia-02": cfg.guias && cfg.guias.guia02Url,
      "guia-03": cfg.guias && cfg.guias.guia03Url,
      "guia-04": cfg.guias && cfg.guias.guia04Url,
      "instagram": cfg.contacto && cfg.contacto.instagramUrl,
      "email": cfg.contacto && cfg.contacto.email ? "mailto:" + cfg.contacto.email : ""
    };

    document.querySelectorAll("[data-p6-link]").forEach(function (el) {
      const key = el.getAttribute("data-p6-link");
      if (links[key]) {
        el.setAttribute("href", links[key]);
      }
    });

    const texts = {
      "libro-precio-actual": cfg.libro && cfg.libro.precioActual,
      "libro-precio-antes": cfg.libro && cfg.libro.precioAntes,
      "libro-cupos": cfg.libro && cfg.libro.cuposTexto,
      "libro-cta": cfg.libro && cfg.libro.textoBoton,
      "ruta-cero-cta": cfg.rutaCero && cfg.rutaCero.textoBoton,
      "contacto-email": cfg.contacto && cfg.contacto.email,
      "contacto-ig": cfg.contacto && cfg.contacto.instagramHandle
    };

    document.querySelectorAll("[data-p6-text]").forEach(function (el) {
      const key = el.getAttribute("data-p6-text");
      if (texts[key] !== undefined && texts[key] !== null) {
        el.textContent = texts[key];
      }
    });

    const embedSlot = document.getElementById("hotmart-send-slot");
    if (embedSlot && cfg.rutaCero && cfg.rutaCero.hotmartSendEmbedHtml && cfg.rutaCero.hotmartSendEmbedHtml.trim() !== "") {
      embedSlot.innerHTML = cfg.rutaCero.hotmartSendEmbedHtml;
      const sendForm = embedSlot.querySelector("form[klicksend-form-id]");
      if (sendForm && window.location.search) {
        try {
          const pageParams = new URLSearchParams(window.location.search);
          const formUrl = new URL(sendForm.action);
          pageParams.forEach(function (val, key) {
            if (!formUrl.searchParams.has(key)) formUrl.searchParams.set(key, val);
          });
          sendForm.action = formUrl.toString();
        } catch (_) {}
      }
    }
  }

  /* 2. Montar ScrollCraft (primitivas fluidas: flow, data-sc-in, count, tilt, magnet, progress) */
  function initScrollCraft() {
    if (window.ScrollCraft && typeof window.ScrollCraft.mount === "function") {
      window.ScrollCraft.mount(document);
      return true;
    }
    return false;
  }

  /* Fallback de barra superior si ScrollCraft no está disponible */
  function initReadProgressFallback() {
    const bar = document.querySelector("[data-sc-progress]");
    if (!bar) return;

    let ticking = false;
    function update() {
      ticking = false;
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const ratio = Math.min(Math.max(window.scrollY / max, 0), 1);
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();
  }

  /* 3. Auditoría de Corte en Vivo (scroll-driven con --sc-p + control manual) */
  function initAuditSignatureMove() {
    const section = document.getElementById("metodo");
    const sheet = document.getElementById("audit-sheet");
    const btnOverride = document.getElementById("btn-override");
    const btnRetained = document.getElementById("btn-retained");
    const metricVal = document.getElementById("audit-finish-day");
    const metricSub = document.getElementById("audit-finish-note");
    const barLabel = document.getElementById("bar-pruebas-label");
    const hint = document.getElementById("audit-scroll-hint");

    if (!section || !sheet || !btnOverride || !btnRetained) return;

    let manualLock = false;
    let currentMode = "override";

    function setMode(mode) {
      if (currentMode === mode) return;
      currentMode = mode;
      const isReal = mode === "retained";
      sheet.classList.toggle("is-real", isReal);
      btnOverride.setAttribute("aria-pressed", String(!isReal));
      btnRetained.setAttribute("aria-pressed", String(isReal));

      if (isReal) {
        metricVal.textContent = "Día 24 (+10 días reales)";
        metricSub.textContent = "Retained Logic respeta la secuencia Fin-Inicio pendiente tras la Data Date.";
        barLabel.textContent = "Pruebas (10 d reales)";
      } else {
        metricVal.textContent = "Día 14 (entrega aparente)";
        metricSub.textContent = "Progress Override ignora el vínculo pendiente y solapa la actividad sin frentes.";
        barLabel.textContent = "Pruebas (solape falso)";
      }
    }

    btnOverride.addEventListener("click", function () {
      manualLock = true;
      if (hint) hint.textContent = "Modo manual activo: compara ambos criterios cuando quieras.";
      setMode("override");
    });

    btnRetained.addEventListener("click", function () {
      manualLock = true;
      if (hint) hint.textContent = "Modo manual activo: compara ambos criterios cuando quieras.";
      setMode("retained");
    });

    if (reducedMotion) {
      setMode("retained");
      return;
    }

    let ticking = false;
    function syncFromScroll() {
      ticking = false;
      if (manualLock) return;
      const rawP = parseFloat(section.style.getPropertyValue("--sc-p"));
      let p = rawP;
      if (isNaN(p)) {
        const rect = section.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        p = Math.min(Math.max((vh - rect.top) / (rect.height + vh), 0), 1);
      }
      if (p >= 0.42) {
        setMode("retained");
      } else if (p <= 0.28) {
        setMode("override");
      }
    }

    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(syncFromScroll);
      }
    }, { passive: true });
    syncFromScroll();
  }

  /* 4. Profundidad sutil en el Hero + escalímetro móvil en puente de mesa */
  function initHeroAndRulerDepth() {
    if (reducedMotion) return;
    const hero = document.querySelector(".hero-act");
    const bgPlane = hero && hero.querySelector(".hero-plane-bg");
    const gridPlane = hero && hero.querySelector(".hero-plane-grid");
    const objPlane = hero && hero.querySelector(".hero-objects");
    const bridge = document.querySelector(".desk-bridge");

    let ticking = false;
    function update() {
      ticking = false;

      if (bridge) {
        bridge.style.setProperty("--ruler-shift", (-(window.scrollY * 0.25) % 96).toFixed(1) + "px");
      }

      if (!hero || !bgPlane || !gridPlane || !objPlane) return;
      if (window.innerWidth <= 860) {
        bgPlane.style.transform = "";
        gridPlane.style.transform = "";
        objPlane.style.transform = "";
        return;
      }
      const rect = hero.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const scrolled = Math.max(0, -rect.top);
      const clamped = Math.min(scrolled, rect.height);
      bgPlane.style.transform = "translate3d(0," + (clamped * 0.22).toFixed(1) + "px,0) scale(" + (1 + clamped * 0.0001).toFixed(4) + ")";
      gridPlane.style.transform = "translate3d(0," + (clamped * 0.12).toFixed(1) + "px,0)";
      objPlane.style.transform = "translate3d(0," + (-clamped * 0.09).toFixed(1) + "px,0)";
    }

    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  /* 5. Pestaña activa en barra de expediente */
  function initNavHighlight() {
    const links = Array.from(document.querySelectorAll(".dossier-tabs a"));
    const targets = links
      .map(function (a) { return document.querySelector(a.getAttribute("href")); })
      .filter(Boolean);

    if (!("IntersectionObserver" in window) || targets.length === 0) return;

    const obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        const id = "#" + entry.target.id;
        links.forEach(function (a) {
          a.classList.toggle("is-active", a.getAttribute("href") === id);
        });
      });
    }, { rootMargin: "-30% 0px -55% 0px" });

    targets.forEach(function (t) { obs.observe(t); });
  }

  /* 6. Red de seguridad para entradas y contadores ScrollCraft (jamás dejar 0 o invisible) */
  function initRevealSafetyNet() {
    const nodes = Array.from(document.querySelectorAll("[data-sc-in]"));
    const counters = Array.from(document.querySelectorAll("[data-sc-count]"));

    function revealNode(el, instant) {
      if (el.dataset.scRevealed === "1") return;
      el.dataset.scRevealed = "1";
      el.classList.add("sc-in");
      const stagger = parseFloat(el.getAttribute("data-sc-stagger"));
      if (!isNaN(stagger)) {
        Array.prototype.forEach.call(el.children, function (kid, idx) {
          kid.style.transitionDelay = instant ? "0ms" : (idx * stagger) + "ms";
          kid.classList.add("sc-in");
        });
      }
    }

    function ensureCounter(el, instant) {
      if (el.dataset.scCountSafe === "1") return;
      const spec = (el.getAttribute("data-sc-count") || "").trim().split(/\s+/);
      const target = parseFloat(String(spec[1] || "0").replace(/,/g, "")) || 0;
      const current = parseFloat(String(el.textContent || "0").replace(/,/g, "")) || 0;
      if (current >= target) {
        el.dataset.scCountSafe = "1";
        return;
      }
      el.dataset.scCountSafe = "1";
      if (reducedMotion || instant) {
        el.textContent = String(spec[1] || target);
        return;
      }
      const ms = parseFloat(el.getAttribute("data-sc-count-ms")) || 1000;
      const startVal = current;
      let t0 = null;
      function step(now) {
        if (t0 === null) t0 = now;
        const t = Math.min((now - t0) / ms, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = String(Math.round(startVal + (target - startVal) * eased));
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    let ticking = false;
    function scan() {
      ticking = false;
      const vh = window.innerHeight || 800;
      const thresholdY = vh * 0.96;
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (el.dataset.scRevealed === "1") continue;
        const r = el.getBoundingClientRect();
        if (r.top <= thresholdY) {
          revealNode(el, r.bottom < 0);
        }
      }
      for (let j = 0; j < counters.length; j++) {
        const c = counters[j];
        if (c.dataset.scCountSafe === "1") continue;
        const rc = c.getBoundingClientRect();
        if (rc.top <= thresholdY) {
          ensureCounter(c, rc.bottom < 0);
        }
      }
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(scan);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("hashchange", function () { setTimeout(scan, 60); });
    scan();
    setTimeout(scan, 150);
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyHotmartConfig();
    const scReady = initScrollCraft();
    if (!scReady) initReadProgressFallback();
    initRevealSafetyNet();
    initAuditSignatureMove();
    initHeroAndRulerDepth();
    initNavHighlight();
  });
})();
