/* =========================================================================
   P6 en Obra — Interacciones editoriales para Guías Técnicas (/guias/)
   ========================================================================= */
(function () {
  "use strict";

  /* 1. Sincronizar enlaces y precio desde ../config.js (con detección regional Chile/Internacional) */
  function applySharedConfig() {
    var cfg = window.P6_HOTMART_CONFIG;
    if (!cfg) return;

    var CHILE_TZ = {
      "America/Santiago": true,
      "America/Punta_Arenas": true,
      "Pacific/Easter": true
    };
    var isChile = false;
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz && CHILE_TZ[tz]) isChile = true;
    } catch (_) {}

    var libroCfg = (isChile && cfg.libro && cfg.libro.chile) ? cfg.libro.chile : (cfg.libro || {});

    var links = {
      "libro-checkout": libroCfg.urlCheckout,
      "instagram": cfg.contacto && cfg.contacto.instagramUrl,
      "email": cfg.contacto && cfg.contacto.email ? "mailto:" + cfg.contacto.email : ""
    };

    document.querySelectorAll("[data-p6-link]").forEach(function (el) {
      var key = el.getAttribute("data-p6-link");
      if (links[key]) el.setAttribute("href", links[key]);
      if (key === "libro-checkout") {
        el.setAttribute("data-p6-region", isChile ? "chile" : "internacional");
        if (libroCfg.textoBoton) el.textContent = libroCfg.textoBoton;
      }
    });

    var texts = {
      "libro-precio-actual": libroCfg.precioActual,
      "libro-precio-antes": libroCfg.precioAntes,
      "libro-cta": libroCfg.textoBoton,
      "contacto-email": cfg.contacto && cfg.contacto.email,
      "contacto-ig": cfg.contacto && cfg.contacto.instagramHandle
    };

    document.querySelectorAll("[data-p6-text]").forEach(function (el) {
      var key = el.getAttribute("data-p6-text");
      if (texts[key] !== undefined && texts[key] !== null) {
        el.textContent = texts[key];
      }
    });
  }

  /* 2. Barra superior de progreso de lectura */
  function initReadProgress() {
    var bar = document.querySelector(".read-progress");
    if (!bar) return;

    var ticking = false;
    function update() {
      ticking = false;
      var doc = document.documentElement;
      var scrollTop = window.scrollY || doc.scrollTop || 0;
      var maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 1);
      var pct = Math.min(Math.max((scrollTop / maxScroll) * 100, 0), 100);
      bar.style.width = pct.toFixed(1) + "%";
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

  /* 3. Índice lateral interactivo + colapsable en móvil */
  function initToc() {
    var tocLinks = Array.from(document.querySelectorAll(".toc-list a[href^='#']"));
    var toggle = document.querySelector(".toc-toggle");
    var list = document.querySelector(".toc-list");

    if (toggle && list) {
      if (window.innerWidth <= 960) {
        list.classList.add("is-collapsed");
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "Mostrar";
      }
      toggle.addEventListener("click", function () {
        var collapsed = list.classList.toggle("is-collapsed");
        toggle.setAttribute("aria-expanded", String(!collapsed));
        toggle.textContent = collapsed ? "Mostrar" : "Ocultar";
      });
    }

    if (!("IntersectionObserver" in window) || tocLinks.length === 0) return;

    var sections = tocLinks
      .map(function (a) { return document.querySelector(a.getAttribute("href")); })
      .filter(Boolean);

    if (sections.length === 0) return;

    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var hash = "#" + entry.target.id;
        tocLinks.forEach(function (a) {
          a.classList.toggle("is-current", a.getAttribute("href") === hash);
        });
      });
    }, { rootMargin: "-15% 0px -70% 0px" });

    sections.forEach(function (sec) { obs.observe(sec); });
  }

  /* 4. Botones para copiar fórmulas de Excel */
  function initFormulaCopy() {
    document.querySelectorAll(".formula-copy[data-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy") || "";
        var orig = btn.textContent;
        function done() {
          btn.textContent = "Copiada";
          setTimeout(function () { btn.textContent = orig; }, 1600);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(done);
        } else {
          var ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.left = "-9999px";
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); } catch (_) {}
          document.body.removeChild(ta);
          done();
        }
      });
    });
  }

  /* 5. Checklist interactivo con progreso y persistencia local */
  function initChecklist() {
    document.querySelectorAll("[data-checklist-id]").forEach(function (wrap) {
      var id = "p6_chk_" + wrap.getAttribute("data-checklist-id");
      var boxes = Array.from(wrap.querySelectorAll("input[type='checkbox']"));
      var countEl = wrap.querySelector(".checklist-count");
      var barEl = wrap.querySelector(".checklist-bar__fill");
      if (boxes.length === 0) return;

      var saved = [];
      try {
        saved = JSON.parse(localStorage.getItem(id) || "[]");
      } catch (_) {
        saved = [];
      }

      boxes.forEach(function (box, idx) {
        if (saved[idx]) box.checked = true;
      });

      function refresh() {
        var checked = 0;
        var state = boxes.map(function (box) {
          var lbl = box.closest("label");
          if (lbl) lbl.classList.toggle("is-checked", box.checked);
          if (box.checked) checked++;
          return box.checked;
        });
        if (countEl) {
          countEl.textContent = checked + " de " + boxes.length + " verificados";
        }
        if (barEl) {
          barEl.style.width = ((checked / boxes.length) * 100).toFixed(0) + "%";
        }
        try {
          localStorage.setItem(id, JSON.stringify(state));
        } catch (_) {}
      }

      boxes.forEach(function (box) {
        box.addEventListener("change", refresh);
      });
      refresh();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    applySharedConfig();
    initReadProgress();
    initToc();
    initFormulaCopy();
    initChecklist();
  });
})();
