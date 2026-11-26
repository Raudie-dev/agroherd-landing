/* ==========================================================================
   AgroHerd — Landing Page Editorial Interactions (Vanilla JS)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initResponsiveNavbar();
  initScrollspy();
  initDeviceBrowserTabs();
  initBentoTelemetry();
  initBarChart();
  initDemoDialog();
  initScrollReveals();
});

function initDeviceBrowserTabs() {
  const tabs = Array.from(document.querySelectorAll('.device-tab'));
  const panels = Array.from(document.querySelectorAll('[data-view-panel]'));
  if (!tabs.length || !panels.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.deviceView;
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      panels.forEach((panel) => {
        panel.hidden = panel.dataset.viewPanel !== target;
      });
    });
  });
}

/* --------------------------------------------------------------------------
   1. Responsive Navbar (Inline cuando cabe, Popover nativo cuando no cabe)
   -------------------------------------------------------------------------- */
function initResponsiveNavbar() {
  const header = document.getElementById('site-header');
  const inner = header?.querySelector('.header-inner');
  const menu = document.getElementById('site-menu');
  if (!header || !inner || !menu) return;

  let lastMeasuredWidth = 0;

  const updateNavLayout = () => {
    const currentWidth = header.clientWidth;
    const isCurrentlyWide = header.classList.contains('is-wide');
    if (!isCurrentlyWide && currentWidth <= lastMeasuredWidth && lastMeasuredWidth !== 0) {
      return;
    }
    lastMeasuredWidth = currentWidth;

    const wasOpen = menu.matches(':popover-open') || menu.classList.contains(':popover-open');
    header.classList.add('is-measuring');
    header.classList.add('is-wide');
    menu.removeAttribute('popover');

    const fitsInline = inner.scrollWidth <= inner.clientWidth + 1;
    header.classList.toggle('is-wide', fitsInline);

    if (fitsInline) {
      menu.removeAttribute('popover');
    } else {
      menu.setAttribute('popover', 'auto');
      if (wasOpen && typeof menu.showPopover === 'function') {
        try {
          menu.showPopover();
        } catch {
          // Ignorar si ya está abierto
        }
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove('is-measuring');
    });
  };

  const ro = new ResizeObserver(updateNavLayout);
  ro.observe(header);
  ro.observe(menu);
  updateNavLayout();

  menu.addEventListener('click', (event) => {
    if (event.target.closest('a') && !header.classList.contains('is-wide')) {
      if (typeof menu.hidePopover === 'function') {
        try {
          menu.hidePopover();
        } catch {
          // Ignorar
        }
      }
    }
  });
}

/* --------------------------------------------------------------------------
   2. Scrollspy (Nativo con scroll-target-group + Fallback IntersectionObserver)
   -------------------------------------------------------------------------- */
function initScrollspy() {
  const navLinks = Array.from(document.querySelectorAll('#site-menu a[href^="#"]'));
  if (!navLinks.length) return;

  const supportsScrollTargetGroup =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('scroll-target-group: auto');

  if (supportsScrollTargetGroup) {
    const syncAriaCurrent = () => {
      const currentLink = document.querySelector('#site-menu a:target-current');
      navLinks.forEach((link) => {
        link.setAttribute('aria-current', link === currentLink ? 'true' : 'false');
      });
    };
    syncAriaCurrent();
    document.addEventListener('scrollend', syncAriaCurrent);
    return;
  }

  const sectionMap = navLinks
    .map((link) => {
      const id = link.getAttribute('href')?.slice(1);
      const section = id ? document.getElementById(id) : null;
      return section ? { link, section } : null;
    })
    .filter(Boolean);

  const setActiveLink = (activeLink) => {
    navLinks.forEach((link) => {
      const isActive = link === activeLink;
      link.classList.toggle('target-current', isActive);
      link.setAttribute('aria-current', isActive ? 'true' : 'false');
    });
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const match = sectionMap.find((item) => item.section === entry.target);
          if (match) setActiveLink(match.link);
        }
      });
    },
    { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
  );

  sectionMap.forEach(({ section }) => observer.observe(section));
}

/* --------------------------------------------------------------------------
   3. Bento Live Telemetry Switcher + Simulador RFID
   -------------------------------------------------------------------------- */
function initBentoTelemetry() {
  const tabs = Array.from(document.querySelectorAll('.bento-tab'));
  const kicker = document.getElementById('live-kicker');
  const status = document.getElementById('live-status');
  const label1 = document.getElementById('live-label-1');
  const val1 = document.getElementById('live-val-1');
  const label2 = document.getElementById('live-label-2');
  const val2 = document.getElementById('live-val-2');
  const log = document.getElementById('live-log');
  const simBtn = document.getElementById('btn-sim-pulse');

  if (!tabs.length || !kicker || !status || !val1 || !val2 || !log || !simBtn) return;

  let currentMode = 'portal';
  let pulseCount = 0;

  const modes = {
    portal: {
      kicker: 'PORTAL NORTE · MANGA #02',
      status: 'En línea',
      l1: 'Última caravana',
      v1: 'AR-00948172',
      l2: 'Sentido / Estado',
      v2: 'Entrada → Corral B',
      log: '08:04:12 · Lote #14 · 48 cabezas registradas sin duplicados',
    },
    handheld: {
      kicker: 'HANDHELD CAMPO · BASTÓN #01',
      status: 'Cola Offline (18)',
      l1: 'Caravana escaneada',
      v1: 'AR-00948209',
      l2: 'Almacenamiento local',
      v2: '18 eventos en cola',
      log: '07:58:40 · Bastón respondió con LED verde y pitido de confirmación',
    },
    office: {
      kicker: 'OFICINA CENTRAL · CONTROL RBAC',
      status: 'Sincronizado',
      l1: 'Rodeo trazado',
      v1: '1.420 cabezas',
      l2: 'Permisos activos',
      v2: '4 roles en campo',
      log: '08:02:00 · Veterinario aprobó protocolo sanitario del Lote #14',
    },
  };

  const render = (modeKey) => {
    const d = modes[modeKey];
    if (!d) return;
    kicker.textContent = d.kicker;
    status.textContent = d.status;
    label1.textContent = d.l1;
    val1.textContent = d.v1;
    label2.textContent = d.l2;
    val2.textContent = d.v2;
    log.textContent = d.log;
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      currentMode = tab.dataset.mode || 'portal';
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      render(currentMode);
    });
  });

  simBtn.addEventListener('click', () => {
    pulseCount += 1;
    const tag = `AR-00${948250 + pulseCount * 7}`;
    const weight = 310 + ((pulseCount * 19) % 140);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');

    val1.textContent = tag;
    val2.textContent = `${weight} kg · Validada`;
    log.textContent = `${hh}:${mm}:${ss} · Lectura #${pulseCount} guardada en ${currentMode === 'handheld' ? 'cola offline' : 'tiempo real'}`;
  });
}

/* --------------------------------------------------------------------------
   4. Gráfico de Barras Interactivo (Pesajes / Sanidad)
   -------------------------------------------------------------------------- */
function initBarChart() {
  const container = document.getElementById('bar-chart');
  const buttons = Array.from(document.querySelectorAll('.chart-btn'));
  if (!container || !buttons.length) return;

  const seriesData = {
    pesajes: [
      { m: 'Mar', base: 42, top: 24 },
      { m: 'Abr', base: 56, top: 28 },
      { m: 'May', base: 48, top: 32 },
      { m: 'Jun', base: 64, top: 30 },
      { m: 'Jul', base: 58, top: 36 },
      { m: 'Ago', base: 70, top: 26 },
      { m: 'Sep', base: 74, top: 24 },
      { m: 'Oct', base: 68, top: 34 },
    ],
    sanidad: [
      { m: 'Mar', base: 30, top: 44 },
      { m: 'Abr', base: 38, top: 36 },
      { m: 'May', base: 52, top: 28 },
      { m: 'Jun', base: 40, top: 42 },
      { m: 'Jul', base: 46, top: 48 },
      { m: 'Ago', base: 60, top: 32 },
      { m: 'Sep', base: 54, top: 40 },
      { m: 'Oct', base: 62, top: 36 },
    ],
  };

  const renderChart = (key) => {
    const items = seriesData[key] || seriesData.pesajes;
    container.innerHTML = items
      .map(
        (item) => `
      <div class="bar-col">
        <div class="bar-stack" title="${item.m}: ${item.base + item.top} eventos">
          <div class="bar-seg-top" style="height: ${item.top}%;"></div>
          <div class="bar-seg-base" style="height: ${item.base}%;"></div>
        </div>
        <span class="bar-label">${item.m}</span>
      </div>`
      )
      .join('');
  };

  renderChart('pesajes');

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.series || 'pesajes';
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      renderChart(key);
    });
  });
}

/* --------------------------------------------------------------------------
   5. Modal Nativo <dialog> (Solicitud de Demo)
   -------------------------------------------------------------------------- */
function initDemoDialog() {
  const dialog = document.getElementById('demo-dialog');
  const form = document.getElementById('demo-form');
  const feedback = document.getElementById('demo-feedback');
  const cancelBtn = document.getElementById('btn-demo-cancel');
  if (!dialog || !form || !feedback || !cancelBtn) return;

  if (!('commandForElement' in HTMLButtonElement.prototype)) {
    document.querySelectorAll('[data-open-demo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!dialog.open) dialog.showModal();
      });
    });
  }

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    });
  }

  cancelBtn.addEventListener('click', () => {
    dialog.close('cancel');
  });

  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const nameInput = document.getElementById('demo-name');
    const farmInput = document.getElementById('demo-farm');
    const emailInput = document.getElementById('demo-email');

    if (!nameInput.value.trim() || !farmInput.value.trim() || !emailInput.validity.valid) {
      feedback.hidden = false;
      feedback.className = 'form-feedback is-error';
      feedback.textContent = 'Por favor completa tu nombre, establecimiento y un correo válido.';
      return;
    }

    feedback.hidden = false;
    feedback.className = 'form-feedback is-success';
    feedback.textContent = `¡Gracias, ${nameInput.value.trim()}! Registramos tu solicitud para ${farmInput.value.trim()}. Te contactaremos a la brevedad.`;
    form.reset();
  });
}

/* --------------------------------------------------------------------------
   6. Scroll Reveals (Progresivo y respetando prefers-reduced-motion)
   -------------------------------------------------------------------------- */
function initScrollReveals() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion || !('IntersectionObserver' in window)) return;

  const elements = Array.from(document.querySelectorAll('.reveal'));
  if (!elements.length) return;

  const revealVisibleOrAbove = () => {
    elements.forEach((el) => {
      if (el.classList.contains('is-pending') && el.getBoundingClientRect().top <= window.innerHeight + 120) {
        el.classList.remove('is-pending');
      }
    });
  };

  elements.forEach((el) => {
    if (el.getBoundingClientRect().top > window.innerHeight + 80) {
      el.classList.add('is-pending');
    }
  });

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.remove('is-pending');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.01, rootMargin: '120px 0px 120px 0px' }
  );

  elements.forEach((el) => {
    if (el.classList.contains('is-pending')) observer.observe(el);
  });

  window.addEventListener('scroll', revealVisibleOrAbove, { passive: true });
}
