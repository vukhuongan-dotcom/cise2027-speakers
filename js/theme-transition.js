/* ==========================================================================
   MED-WEB THEME TRANSITION — CIRCULAR WIPE 750ms RUNTIME (P1 STANDARD)
   Trích xuất từ ptdtt-manager (FEAT-332). Zero-dependency IIFE.
   Public API:
     window.MedThemeTransition = {
       toggle(triggerEl, opts),
       applyInstant(nextTheme, opts),
       getIconSvg(isDark, size, animate),
       updateMetaThemeColor(theme, colors),
       updateToggleButton(btn, theme, opts),
       DEFAULTS
     }
   ========================================================================== */
(function (global) {
  "use strict";

  const DEFAULT_TRIGGER_SELECTOR =
    ".theme-toggle-btn, .mobile-theme-toggle, .login-theme-toggle, [data-theme-toggle]";

  // Nhãn tiếng Việt Zero-Color-Code (tuyệt đối không lộ mã màu hex/rgb/hsl ra UI)
  const DEFAULT_LABELS = {
    light: "Giao diện sáng",
    dark: "Giao diện tối",
    toLightAria: "Chuyển sang giao diện sáng",
    toDarkAria: "Chuyển sang giao diện tối",
  };

  // Chỉ dùng cho <meta name="theme-color">, không hiển thị ra văn bản giao diện
  const DEFAULT_META_COLORS = {
    light: "#FFFFFF",
    dark: "#0C1022",
  };

  const DEFAULTS = Object.freeze({
    durationMs: 750,
    iconSpinMs: 420,
    easing: "cubic-bezier(0.4, 0, 0.2, 1)",
  });

  let _activeTransition = null;
  let _pendingTheme = null;
  let _fallbackTimer = null;

  function _normalizeTheme(theme) {
    return theme === "dark" ? "dark" : "light";
  }

  function _isReducedMotion() {
    return Boolean(
      global.matchMedia &&
        global.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function _persistTheme(storageKey, theme) {
    if (!storageKey) return;
    try {
      if (global.localStorage && typeof global.localStorage.setItem === "function") {
        global.localStorage.setItem(storageKey, theme);
      }
    } catch (_err) {
      /* Bỏ qua lỗi quota hoặc chế độ ẩn danh khóa localStorage */
    }
  }

  function getIconSvg(isDark, size, animate) {
    const px = Number.isFinite(Number(size)) && Number(size) > 0 ? Number(size) : 16;
    const cls = animate ? ' class="theme-icon-spin"' : "";
    if (isDark) {
      return (
        `<svg${cls} width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" ` +
        `stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
        `<circle cx="12" cy="12" r="5"/>` +
        `<line x1="12" y1="1" x2="12" y2="3"/>` +
        `<line x1="12" y1="21" x2="12" y2="23"/>` +
        `<line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>` +
        `<line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>` +
        `<line x1="1" y1="12" x2="3" y2="12"/>` +
        `<line x1="21" y1="12" x2="23" y2="12"/>` +
        `<line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>` +
        `<line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>` +
        `</svg>`
      );
    }
    return (
      `<svg${cls} width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" ` +
      `stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
      `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>` +
      `</svg>`
    );
  }

  function updateMetaThemeColor(theme, colors) {
    if (!document || typeof document.querySelector !== "function") return;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    const palette = colors || DEFAULT_META_COLORS;
    meta.setAttribute("content", _normalizeTheme(theme) === "dark" ? palette.dark : palette.light);
  }

  function updateToggleButton(btn, theme, opts) {
    if (!btn || typeof btn.setAttribute !== "function") return;
    const options = opts || {};
    const labels = Object.assign({}, DEFAULT_LABELS, options.labels || {});
    const isDark = _normalizeTheme(theme) === "dark";
    const labelText = isDark ? labels.light : labels.dark;
    const ariaText = options.verboseAria
      ? isDark
        ? labels.toLightAria
        : labels.toDarkAria
      : labelText;

    btn.setAttribute("aria-pressed", isDark ? "true" : "false");
    btn.setAttribute("aria-label", ariaText);
    btn.title = labelText;

    const labelEl =
      options.labelEl ||
      (typeof btn.querySelector === "function" ? btn.querySelector("[data-theme-label]") : null);
    if (labelEl) {
      labelEl.textContent = labelText;
    }

    if (options.updateIcon !== false) {
      const iconTarget =
        options.iconTarget ||
        (typeof btn.querySelector === "function" ? btn.querySelector("[data-theme-icon]") : null) ||
        (labelEl ? null : btn);
      if (iconTarget) {
        iconTarget.innerHTML = getIconSvg(isDark, options.iconSize || 16, Boolean(options.animateIcon));
      }
    }
  }

  function _updateRegisteredButtons(theme, opts, animateIcon) {
    const options = opts || {};
    let list = null;
    if (options.toggleButtons) {
      list = Array.from(options.toggleButtons);
    } else if (options.toggleSelector && typeof document.querySelectorAll === "function") {
      list = Array.from(document.querySelectorAll(options.toggleSelector));
    }
    if (!list) return;
    list.forEach((btn) => {
      updateToggleButton(btn, theme, {
        labels: options.labels,
        verboseAria: options.verboseAria,
        iconSize: options.iconSize,
        updateIcon: options.updateIcon,
        animateIcon,
      });
    });
  }

  function _runApplyCallbacks(nextTheme, opts, meta) {
    const options = opts || {};
    const root = document.documentElement;
    const attrName = options.attrName || "data-theme";

    if (typeof options.onBeforeApply === "function") {
      options.onBeforeApply(nextTheme, meta);
    }

    root.setAttribute(attrName, nextTheme);
    _persistTheme(options.storageKey, nextTheme);

    if (options.updateMeta !== false) {
      updateMetaThemeColor(nextTheme, options.metaColors);
    }

    _updateRegisteredButtons(nextTheme, options, meta.animateIcon);

    if (typeof options.onUpdateLoginToggle === "function") {
      options.onUpdateLoginToggle(nextTheme, { animateIcon: meta.animateIcon });
    }
    if (typeof options.onApply === "function") {
      options.onApply(nextTheme, meta);
    }
    if (typeof options.onAfterApply === "function") {
      options.onAfterApply(nextTheme, meta);
    }
  }

  function _measureOriginAndRadius(triggerEl, opts) {
    const root = document.documentElement;
    const selector = (opts && opts.triggerSelector) || DEFAULT_TRIGGER_SELECTOR;
    let el = triggerEl && typeof triggerEl.getBoundingClientRect === "function" ? triggerEl : null;

    if (
      !el &&
      document.activeElement &&
      typeof document.activeElement.matches === "function" &&
      document.activeElement.matches(selector)
    ) {
      el = document.activeElement;
    }

    const rect = el ? el.getBoundingClientRect() : null;
    const hasRect = Boolean(rect && (rect.width > 0 || rect.height > 0));
    const vw = global.innerWidth || root.clientWidth || 1024;
    const vh = global.innerHeight || root.clientHeight || 768;
    const x = hasRect ? rect.left + rect.width / 2 : vw / 2;
    const y = hasRect ? rect.top + rect.height / 2 : vh / 2;
    const radius = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));

    root.style.setProperty("--theme-vt-x", `${Math.round(x * 100) / 100}px`);
    root.style.setProperty("--theme-vt-y", `${Math.round(y * 100) / 100}px`);
    root.style.setProperty("--theme-vt-r", `${Math.ceil(radius)}px`);
  }

  function applyInstant(nextTheme, opts) {
    const options = opts || {};
    const next = _normalizeTheme(nextTheme);
    if (_activeTransition) {
      try {
        _activeTransition.skipTransition();
      } catch (_err) {
        /* ignore */
      }
      _activeTransition = null;
    }
    _pendingTheme = null;
    document.documentElement.classList.remove("theme-vt-active");
    _runApplyCallbacks(next, options, { animateIcon: false, instant: true });
    return next;
  }

  function toggle(triggerEl, opts) {
    const options = opts || {};
    const root = document.documentElement;
    const attrName = options.attrName || "data-theme";
    const current = _pendingTheme || root.getAttribute(attrName) || "light";
    const next = options.nextTheme
      ? _normalizeTheme(options.nextTheme)
      : current === "dark"
      ? "light"
      : "dark";

    // Rào chắn 1: Đo tọa độ tâm nút & bán kính góc xa nhất TRƯỚC khi đóng menu/sheet
    _measureOriginAndRadius(triggerEl, options);

    const reducedMotion = _isReducedMotion();
    if (reducedMotion || typeof document.startViewTransition !== "function") {
      _pendingTheme = null;
      if (!reducedMotion && options.useCssFallback !== false) {
        root.classList.add("theme-transitioning");
        _runApplyCallbacks(next, options, { animateIcon: false, instant: false });
        if (_fallbackTimer) global.clearTimeout(_fallbackTimer);
        _fallbackTimer = global.setTimeout(() => {
          root.classList.remove("theme-transitioning");
          _fallbackTimer = null;
        }, 260);
      } else {
        _runApplyCallbacks(next, options, { animateIcon: false, instant: true });
      }
      return next;
    }

    // Rào chắn 2: Ngắt transition cũ nếu người dùng bấm liên tiếp
    if (_activeTransition) {
      try {
        _activeTransition.skipTransition();
      } catch (_err) {
        /* ignore */
      }
    }

    _pendingTheme = next;
    root.classList.add("theme-vt-active");

    let vt;
    try {
      vt = document.startViewTransition(() => {
        _runApplyCallbacks(next, options, { animateIcon: true, instant: false });
      });
    } catch (_err) {
      root.classList.remove("theme-vt-active");
      _activeTransition = null;
      _pendingTheme = null;
      _runApplyCallbacks(next, options, { animateIcon: false, instant: true });
      return next;
    }

    _activeTransition = vt;
    const cleanup = () => {
      if (_activeTransition === vt) {
        root.classList.remove("theme-vt-active");
        _activeTransition = null;
        _pendingTheme = null;
      }
    };

    if (vt && vt.finished && typeof vt.finished.finally === "function") {
      vt.finished.catch(() => {}).finally(cleanup);
    } else {
      cleanup();
    }

    return next;
  }

  global.MedThemeTransition = {
    toggle,
    applyInstant,
    getIconSvg,
    updateMetaThemeColor,
    updateToggleButton,
    DEFAULTS,
  };
})(window);
