/* =========================================================================
   P6 en Obra — Lógica de página (ScrollCraft completo + Hotmart + F9 3 pasos)
   ========================================================================= */
(function () {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Aplicar configuración personalizable de Hotmart (config.js) */
  function applyHotmartConfig() {
    const cfg = window.P6_HOTMART_CONFIG;
    if (!cfg) return;

    const regionControlled = Boolean(window.__p6CheckoutRegionControlled);

    const links = {
      "libro-checkout": regionControlled ? "" : (cfg.libro && cfg.libro.urlCheckout),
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
      if (links[key]) el.setAttribute("href", links[key]);
    });

    const texts = {
      "libro-precio-actual": regionControlled ? null : (cfg.libro && cfg.libro.precioActual),
      "libro-precio-antes": regionControlled ? null : (cfg.libro && cfg.libro.precioAntes),
      "libro-cupos": cfg.libro && cfg.libro.cuposTexto,
      "libro-cta": regionControlled ? null : (cfg.libro && cfg.libro.textoBoton),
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
      if (sendForm) {
        if (window.location.search) {
          try {
            const pageParams = new URLSearchParams(window.location.search);
            const formUrl = new URL(sendForm.action);
            pageParams.forEach(function (val, key) {
              if (!formUrl.searchParams.has(key)) formUrl.searchParams.set(key, val);
            });
            sendForm.action = formUrl.toString();
          } catch (_) {}
        }

        // Enviar en segundo plano por iframe oculto para evitar la redirección externa de Hotmart
        const sinkName = "p6-hotmart-send-sink";
        let sink = document.querySelector('iframe[name="' + sinkName + '"]');
        if (!sink) {
          sink = document.createElement("iframe");
          sink.name = sinkName;
          sink.title = "Envío de Ruta Cero";
          sink.setAttribute("aria-hidden", "true");
          sink.tabIndex = -1;
          sink.style.cssText = "display:none;width:0;height:0;border:0;position:absolute;left:-9999px;";
          embedSlot.appendChild(sink);
        }
        sendForm.setAttribute("target", sinkName);

        const doneBox = document.createElement("div");
        doneBox.className = "p6-send-done";
        doneBox.setAttribute("role", "status");
        doneBox.setAttribute("aria-live", "polite");
        doneBox.hidden = true;
        doneBox.innerHTML =
          '<span class="p6-send-done__badge">ENVIADO · REVISA TU CORREO</span>' +
          '<h4 class="p6-send-done__title">¡Enviado! Revisa tu bandeja de entrada.</h4>' +
          '<p class="p6-send-done__text">Acabamos de enviar el enlace de descarga de <strong>Ruta Cero (PDF gratis, 21 páginas)</strong> a <strong class="p6-send-done__email"></strong>. Si no aparece en 2 minutos, revisa Promociones o Spam.</p>' +
          '<button type="button" class="p6-send-done__reset">Enviar a otro correo</button>';
        embedSlot.appendChild(doneBox);

        const emailSpan = doneBox.querySelector(".p6-send-done__email");
        const resetBtn = doneBox.querySelector(".p6-send-done__reset");
        const submitBtn = sendForm.querySelector('button[type="submit"]');
        const defaultSubmitText = submitBtn ? submitBtn.textContent : "ENVIAR RUTA CERO GRATIS ($0)";
        let pendingTimer = null;
        let waitingLoad = false;

        function finishSubmission(sentEmail) {
          if (!waitingLoad) return;
          waitingLoad = false;
          if (pendingTimer) {
            clearTimeout(pendingTimer);
            pendingTimer = null;
          }
          if (emailSpan) emailSpan.textContent = sentEmail;
          sendForm.hidden = true;
          doneBox.hidden = false;
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = defaultSubmitText;
          }
        }

        sink.addEventListener("load", function () {
          if (!waitingLoad) return;
          const emailInput = sendForm.querySelector('input[type="email"]');
          finishSubmission(emailInput ? emailInput.value.trim() : "tu correo");
        });

        sendForm.addEventListener("submit", function () {
          if (!sendForm.checkValidity()) return;
          const emailInput = sendForm.querySelector('input[type="email"]');
          const sentEmail = emailInput ? emailInput.value.trim() : "tu correo";
          waitingLoad = true;
          // Deshabilitar después del dispatch nativo para que el navegador incluya todos los campos en el POST
          setTimeout(function () {
            if (submitBtn) {
              submitBtn.disabled = true;
              submitBtn.textContent = "ENVIANDO...";
            }
          }, 0);
          pendingTimer = setTimeout(function () {
            finishSubmission(sentEmail);
          }, 1400);
        });

        if (resetBtn) {
          resetBtn.addEventListener("click", function () {
            doneBox.hidden = true;
            sendForm.hidden = false;
            sendForm.reset();
            const emailInput = sendForm.querySelector('input[type="email"]');
            if (emailInput) emailInput.focus();
          });
        }
      }
    }
  }

  /* 2. Montar el motor ScrollCraft */
  function initScrollCraft() {
    if (window.ScrollCraft && typeof window.ScrollCraft.mount === "function") {
      window.ScrollCraft.mount(document);
      return true;
    }
    return false;
  }

  /* 3. Signature Move — Auditoría de Corte F9 en 3 pasos claros (Scroll + Clic) */
  function initAuditSignatureMove() {
    const section = document.getElementById("metodo");
    const stage = section && section.querySelector(".audit-stage");
    const sheet = document.getElementById("audit-sheet");
    const buttons = Array.from(document.querySelectorAll(".audit-step[data-step]"));
    const modePill = document.getElementById("audit-mode-pill");
    const fsBadge = document.getElementById("gantt-fs-badge");
    const barRem = document.getElementById("bar-pruebas-rem");
    const metricKicker = document.getElementById("audit-metric-kicker");
    const metricVal = document.getElementById("audit-finish-day");
    const metricSub = document.getElementById("audit-finish-note");
    const progressFill = document.getElementById("audit-progress-fill");
    const hint = document.getElementById("audit-scroll-hint");

    if (!section || !sheet || buttons.length === 0) return;

    const STATES = {
      1: {
        cls: "is-step-1",
        pill: "PASO 1 · CORTE DÍA 4",
        fs: "Vínculo FS · Fin Día 14",
        bar: "10 d pendientes",
        kicker: "ESTADO EN TERRENO · ANTES DE F9",
        day: "¿Día 14 o Día 24?",
        note: "Dos días de Pruebas ya se ejecutaron antes de terminar Cables. La regla que elijas en F9 define la fecha de entrega.",
        progress: "33.33%",
        progressColor: "var(--amarillo)"
      },
      2: {
        cls: "is-step-2",
        pill: "PASO 2 · PROGRESS OVERRIDE",
        fs: "Vínculo FS ignorado",
        bar: "10 d solapados",
        kicker: "RESULTADO CON PROGRESS OVERRIDE",
        day: "Día 14 · Entrega maquillada",
        note: "P6 ignora que Cables aún no termina y programa los 10 d de Pruebas en paralelo, escondiendo el atraso.",
        progress: "66.66%",
        progressColor: "var(--amarillo)"
      },
      3: {
        cls: "is-step-3",
        pill: "PASO 3 · RETAINED LOGIC",
        fs: "Vínculo FS activo · Día 14",
        bar: "10 d (D14 → D24)",
        kicker: "RESULTADO REAL CON RETAINED LOGIC",
        day: "Día 24 · +10 días de atraso real",
        note: "P6 respeta la secuencia Fin-Inicio: Pruebas espera a que Cables termine el Día 14 y la entrega salta al Día 24.",
        progress: "100%",
        progressColor: "var(--rojo)"
      }
    };

    let currentStep = 0;
    let manualLock = false;

    function applyStep(stepNum) {
      const n = Number(stepNum);
      if (!STATES[n] || currentStep === n) return;
      currentStep = n;
      const st = STATES[n];

      sheet.classList.remove("is-step-1", "is-step-2", "is-step-3");
      sheet.classList.add(st.cls);

      if (stage) stage.setAttribute("data-sc-verify-state", "step-" + n);
      if (modePill) modePill.textContent = st.pill;
      if (fsBadge) fsBadge.textContent = st.fs;
      if (barRem) barRem.textContent = st.bar;
      if (metricKicker) metricKicker.textContent = st.kicker;
      if (metricVal) metricVal.textContent = st.day;
      if (metricSub) metricSub.textContent = st.note;
      if (progressFill) {
        progressFill.style.width = st.progress;
        progressFill.style.backgroundColor = st.progressColor;
      }

      buttons.forEach(function (btn) {
        const active = Number(btn.getAttribute("data-step")) === n;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const targetStep = Number(btn.getAttribute("data-step"));
        manualLock = true;
        applyStep(targetStep);
        if (hint) {
          hint.textContent = "Paso " + targetStep + " seleccionado manualmente · haz clic en otro paso para comparar.";
        }
      });
    });

    if (reducedMotion) {
      applyStep(3);
      return;
    }

    applyStep(1);

    let ticking = false;
    function syncFromScroll() {
      ticking = false;
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 800;

      /* Si el visitante sale del bloque, devolvemos el control fluido al scroll */
      if (rect.bottom < 0 || rect.top > vh) {
        manualLock = false;
        if (hint) {
          hint.textContent = "Desplaza para avanzar los 3 pasos automáticamente o selecciona cualquiera con un clic.";
        }
      }
      if (manualLock) return;

      const isPinnedDesktop = window.innerWidth > 960 && window.innerHeight > 640;
      let p;
      if (isPinnedDesktop) {
        const rawP = parseFloat(section.style.getPropertyValue("--sc-p"));
        p = isNaN(rawP) ? 0 : rawP;
      } else {
        p = Math.min(Math.max((vh * 0.72 - rect.top) / Math.max(rect.height, 1), 0), 1);
      }

      if (p < 0.30) {
        applyStep(1);
      } else if (p < 0.64) {
        applyStep(2);
      } else {
        applyStep(3);
      }
    }

    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(syncFromScroll);
      }
    }, { passive: true });
    window.addEventListener("resize", syncFromScroll, { passive: true });
    syncFromScroll();
  }

  /* 4. Escalímetro móvil en puente de mesa */
  function initDeskBridgeRuler() {
    if (reducedMotion) return;
    const bridge = document.querySelector(".desk-bridge");
    if (!bridge) return;

    let ticking = false;
    function update() {
      ticking = false;
      bridge.style.setProperty("--ruler-shift", (-(window.scrollY * 0.25) % 96).toFixed(1) + "px");
    }

    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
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
    }, { rootMargin: "-25% 0px -60% 0px" });

    targets.forEach(function (t) { obs.observe(t); });
  }

  /* 6. Red de seguridad para entradas y contadores (jamás dejar invisible o en 0) */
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
        if (r.top <= thresholdY) revealNode(el, r.bottom < 0);
      }
      for (let j = 0; j < counters.length; j++) {
        const c = counters[j];
        if (c.dataset.scCountSafe === "1") continue;
        const rc = c.getBoundingClientRect();
        if (rc.top <= thresholdY) ensureCounter(c, rc.bottom < 0);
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
    setTimeout(scan, 160);
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyHotmartConfig();
    initScrollCraft();
    initRevealSafetyNet();
    initAuditSignatureMove();
    initDeskBridgeRuler();
    initNavHighlight();
  });
})();
