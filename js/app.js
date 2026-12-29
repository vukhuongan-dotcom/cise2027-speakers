/* Main App Orchestrator — Auth, Theme #0C1022, Masthead/Mobile Bottom Bar, Presentation Mode & SW */
(function (global) {
  'use strict';

  const THEME_KEY = 'cise2027_theme';
  const VIEW_TITLES = {
    dashboard: 'Tổng quan Giáo sư Quốc tế',
    dossier: 'Hồ sơ 5 tệp chuẩn & Thư mời BVBD',
    academic: 'Học thuật & Lịch phiên JW Marriott',
    travel: 'Vé máy bay, E-Visa, Khách sạn & Ăn uống',
    onsite: 'Tác nghiệp Hiện trường (20–25/04/2027)',
    milestones: 'Cảnh báo Mốc hạn & Nhắc việc Zalo',
    pending: 'Nhóm Chờ xác nhận tham dự',
  };

  const state = {
    view: 'dashboard',
    user: null,
    localBypass: false,
    speakers: [],
    logistics: {},
    sessions: [],
    milestones: [],
    comms: [],
    restrictedAdmin: null,
    chartsOpen: false,
    dashViewMode: 'cards',
    presentationMode: false,
    scopeMode: 'tq1',
    filters: {
      search: '',
      dept: 'ALL',
      region: 'ALL',
      onsiteStage: 'ALL',
    },
  };

  function applyTheme(theme, opts) {
    const t = theme === 'dark' ? 'dark' : 'light';
    const isDark = t === 'dark';
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem(THEME_KEY, t);
    const meta = document.getElementById('metaThemeColor');
    if (meta) meta.setAttribute('content', isDark ? '#0C1022' : '#FAF9F6');
    const labelText = isDark ? 'Chế độ Sáng' : 'Chế độ Tối';
    const lbl = document.getElementById('themeToggleLabel');
    if (lbl) lbl.textContent = labelText;
    const btn = document.getElementById('themeToggleBtn');
    if (btn) {
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.setAttribute('aria-label', labelText);
      btn.title = labelText;
    }
    const iconWrap = document.getElementById('themeToggleIcon');
    if (iconWrap && global.MedThemeTransition && typeof global.MedThemeTransition.getIconSvg === 'function') {
      iconWrap.innerHTML = global.MedThemeTransition.getIconSvg(isDark, 16, Boolean(opts && opts.animateIcon));
    }
  }

  function resetUiSessionState() {
    state.view = 'dashboard';
    state.chartsOpen = false;
    state.dashViewMode = 'cards';
    state.scopeMode = 'tq1';
    state.filters = {
      search: '',
      dept: 'ALL',
      region: 'ALL',
      onsiteStage: 'ALL',
    };
    setPresentationMode(false);
  }

  function getScopedViewState() {
    const allConfirmed = state.speakers.filter((s) => s.confirmation_status === 'confirmed');
    const tq1Confirmed = allConfirmed.filter((s) => s.hospital_dept_scope === 'TQ1AB');
    const isTq1 = state.scopeMode === 'tq1';
    if (!isTq1) {
      return {
        ...state,
        scopeMode: 'all',
        tq1Count: tq1Confirmed.length,
        allConfirmedCount: allConfirmed.length,
      };
    }
    const allowedIds = new Set(tq1Confirmed.map((s) => s.id));
    return {
      ...state,
      scopeMode: 'tq1',
      tq1Count: tq1Confirmed.length,
      allConfirmedCount: allConfirmed.length,
      speakers: tq1Confirmed,
      sessions: state.sessions.filter((ss) => allowedIds.has(ss.speaker_id)),
      milestones: state.milestones.filter((m) => allowedIds.has(m.speaker_id)),
      comms: state.comms.filter((c) => allowedIds.has(c.speaker_id)),
    };
  }

  function setScopeMode(mode) {
    state.scopeMode = mode === 'all' ? 'all' : 'tq1';
    state.filters.dept = 'ALL';
    state.filters.region = 'ALL';
    if (state.scopeMode === 'tq1' && state.view === 'pending') {
      state.view = 'dashboard';
    }
    renderCurrentView();
  }

  function setPresentationMode(enabled) {
    state.presentationMode = Boolean(enabled);
    document.body.classList.toggle('presentation-mode', state.presentationMode);
    const bar = document.getElementById('presentationExitBar');
    if (bar) bar.classList.toggle('hidden', !state.presentationMode);
    const btn = document.getElementById('presentationToggleBtn');
    if (btn) btn.setAttribute('aria-pressed', state.presentationMode ? 'true' : 'false');
    if (state.presentationMode && (state.view === 'milestones' || state.view === 'pending')) {
      state.view = 'dashboard';
    }
    if (state.user) renderCurrentView();
  }

  function toggleMoreSheet(forceOpen) {
    const sheet = document.getElementById('mobileMoreSheet');
    if (!sheet) return;
    const shouldShow = typeof forceOpen === 'boolean' ? forceOpen : sheet.classList.contains('hidden');
    sheet.classList.toggle('hidden', !shouldShow);
  }

  function updateSidebarBadges(viewState) {
    const src = viewState || getScopedViewState();
    const confirmed = src.speakers.filter((s) => s.confirmation_status === 'confirmed');
    const pending = src.speakers.filter((s) => s.confirmation_status === 'pending');
    const dossierDone = confirmed.filter((s) => s.cv_status === 'completed' && s.invitation_status === 'issued').length;
    const confSessions = src.sessions.filter((ss) => confirmed.some((s) => s.id === ss.speaker_id)).length;
    const travelDone = confirmed.filter((s) => (src.logistics[s.id] || {}).flight_outbound).length;
    const urgentCount = src.milestones.filter((m) => {
      const sp = confirmed.find((s) => s.id === m.speaker_id);
      return sp && CiseUI.computeUrgencyTier(m).tier === 'red';
    }).length;

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setTxt('badgeConfirmed', String(confirmed.length));
    setTxt('badgeDossier', `${dossierDone}/${confirmed.length}`);
    const badgeDossierEl = document.getElementById('badgeDossier');
    if (badgeDossierEl) {
      badgeDossierEl.title = `${dossierDone}/${confirmed.length} GS đã hoàn tất trọn bộ CV gốc và thư mời chính thức BVBD`;
    }
    setTxt('badgeSessions', String(confSessions));
    setTxt('badgeTravel', `${travelDone}/${confirmed.length}`);
    setTxt('badgeUrgent', String(urgentCount));
    setTxt('badgePending', String(pending.length).padStart(2, '0'));

    const hidePending = src.scopeMode === 'tq1';
    const sidePending = document.querySelector('#sidebarNav [data-view="pending"]');
    if (sidePending) sidePending.classList.toggle('hidden', hidePending);
    const sheetPending = document.querySelector('[data-sheet-view="pending"]');
    if (sheetPending) sheetPending.classList.toggle('hidden', hidePending);
  }

  function renderCurrentView() {
    if (!state.user) return;
    if (state.scopeMode === 'tq1' && state.view === 'pending') {
      state.view = 'dashboard';
    }
    const viewState = getScopedViewState();
    updateSidebarBadges(viewState);
    document.title = `${VIEW_TITLES[state.view] || 'CISE 2027'} — Bệnh viện Bình Dân`;

    document.querySelectorAll('#sidebarNav [data-view]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-view') === state.view);
    });

    const isMoreView = ['academic', 'travel', 'pending'].includes(state.view);
    document.querySelectorAll('#mobileBottomNav [data-mview]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-mview') === state.view);
    });
    const moreBtn = document.getElementById('mobileMoreBtn');
    if (moreBtn) moreBtn.classList.toggle('active', isMoreView);

    const container = document.getElementById('viewContainer');
    const callbacks = {
      onOpenSpeaker: (id, tab) => CiseModal.openModal(state, id, tab || 'profile'),
      onChangeScope: (mode) => setScopeMode(mode),
      onCompleteMilestone: async (mid) => {
        try {
          await CiseAPI.patchMilestone(mid, { status: 'completed', blocker_note: '' });
          CiseUI.showToast('Đã đánh dấu hoàn tất mốc công việc.');
          await refreshSnapshot(true);
        } catch (err) {
          CiseUI.showToast(err.message, true);
        }
      },
      onConfirmPending: async (spkId) => {
        try {
          const res = await CiseAPI.confirmSpeaker(spkId);
          CiseUI.showToast(`Đã xác nhận tham dự: ${res.speaker.full_name} (Thư mục ${res.speaker.drive_folder_name}).`);
          await refreshSnapshot(true);
        } catch (err) {
          CiseUI.showToast(err.message, true);
        }
      },
    };

    if (state.view === 'dashboard') CiseDashboardView.renderDashboard(container, viewState, callbacks);
    else if (state.view === 'dossier') CiseModuleViews.renderDossierView(container, viewState, callbacks);
    else if (state.view === 'academic') CiseModuleViews.renderAcademicView(container, viewState, callbacks);
    else if (state.view === 'travel') CiseModuleViews.renderTravelView(container, viewState, callbacks);
    else if (state.view === 'onsite') CiseModuleViews.renderOnsiteView(container, viewState, callbacks);
    else if (state.view === 'milestones') CiseModuleViews.renderMilestonesView(container, viewState, callbacks);
    else if (state.view === 'pending') CiseModuleViews.renderPendingView(container, viewState, callbacks);

    container.querySelectorAll('[data-scope-mode]').forEach((btn) => {
      btn.addEventListener('click', () => setScopeMode(btn.getAttribute('data-scope-mode')));
    });
  }

  async function refreshSnapshot(force = false) {
    const snap = await CiseAPI.fetchSnapshot(force);
    state.user = snap.user;
    state.localBypass = Boolean(snap.localBypass);
    state.speakers = snap.speakers || [];
    state.logistics = snap.logistics || {};
    state.sessions = snap.sessions || [];
    state.milestones = snap.milestones || [];
    state.comms = snap.comms || [];
    state.restrictedAdmin = snap.restrictedAdmin || null;
    CiseModal.syncState(state);

    const nameEl = document.getElementById('userFullName');
    const roleEl = document.getElementById('userRoleLabel');
    if (nameEl) nameEl.textContent = state.user.full_name;
    if (roleEl) {
      roleEl.textContent = CiseAPI.isStaticMode()
        ? 'Bản công khai (Chỉ xem)'
        : (CiseUI.ROLE_LABELS[state.user.role] || state.user.role);
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.classList.toggle('hidden', CiseAPI.isStaticMode());
      logoutBtn.textContent = (state.localBypass && !CiseAPI.getToken()) ? 'Đổi tài khoản' : 'Đăng xuất';
    }
    renderCurrentView();
  }

  function showAppShell() {
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('appShell').classList.remove('hidden');
  }

  function showBootError(err) {
    showAppShell();
    const container = document.getElementById('viewContainer');
    if (!container) return;
    let msg = (err && err.message) ? err.message : 'Không thể tải dữ liệu từ máy chủ.';
    if (err && typeof err.status === 'number' && err.status >= 500) {
      msg = `Máy chủ đang gặp sự cố (HTTP ${err.status}). Vui lòng thử lại sau ít phút.`;
    } else if (err && !err.status) {
      msg = 'Không thể kết nối máy chủ. Vui lòng kiểm tra đường truyền và thử lại.';
    }
    container.innerHTML = CiseUI.renderErrorState(msg, 'retryBootBtn');
    const retryBtn = document.getElementById('retryBootBtn');
    if (retryBtn) {
      retryBtn.addEventListener('click', async () => {
        try {
          await refreshSnapshot(true);
          CiseUI.showToast('Đã kết nối lại và đồng bộ dữ liệu.');
        } catch (retryErr) {
          showBootError(retryErr);
        }
      });
    }
  }

  function showLoginScreen() {
    document.getElementById('appShell').classList.add('hidden');
    document.getElementById('loginScreen').classList.remove('hidden');
    const savedUser = localStorage.getItem(CiseAPI.REMEMBER_USER_KEY);
    if (savedUser) {
      document.getElementById('loginUsername').value = savedUser;
      document.getElementById('loginPassword').focus();
    }
  }

  async function boot() {
    applyTheme(localStorage.getItem(THEME_KEY) || 'light');
    CiseModal.initModal(() => refreshSnapshot(true));

    if ('serviceWorker' in navigator) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      let swReloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || swReloading) return;
        swReloading = true;
        window.location.reload();
      });
      navigator.serviceWorker.register('./sw.js')
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    }

    window.addEventListener('online', () => {
      const ind = document.getElementById('offlineIndicator');
      if (ind) ind.classList.add('hidden');
    });
    window.addEventListener('offline', () => {
      const ind = document.getElementById('offlineIndicator');
      if (ind) ind.classList.remove('hidden');
    });

    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('loginError');
      errBox.classList.add('hidden');
      const u = document.getElementById('loginUsername').value.trim();
      const p = document.getElementById('loginPassword').value;
      const rem = document.getElementById('rememberUsername').checked;
      try {
        await CiseAPI.login(u, p, rem);
        document.getElementById('loginPassword').value = '';
        resetUiSessionState();
        showAppShell();
        await refreshSnapshot(true);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    });

    document.getElementById('logoutBtn').addEventListener('click', () => {
      const wasLocalDefault = state.localBypass && !CiseAPI.getToken();
      CiseModal.closeModal();
      CiseAPI.clearSession();
      state.user = null;
      resetUiSessionState();
      showLoginScreen();
      CiseUI.showToast(wasLocalDefault ? 'Chọn tài khoản khác để đăng nhập thử nghiệm.' : 'Đã đăng xuất an toàn.');
    });

    const themeBtn = document.getElementById('themeToggleBtn');
    themeBtn.addEventListener('click', () => {
      if (global.MedThemeTransition && typeof global.MedThemeTransition.toggle === 'function') {
        global.MedThemeTransition.toggle(themeBtn, {
          storageKey: THEME_KEY,
          metaColors: { light: '#FAF9F6', dark: '#0C1022' },
          onApply: (next, meta) => {
            applyTheme(next, meta);
            renderCurrentView();
          },
        });
      } else {
        const cur = document.documentElement.getAttribute('data-theme');
        applyTheme(cur === 'dark' ? 'light' : 'dark');
        renderCurrentView();
      }
    });

    const presBtn = document.getElementById('presentationToggleBtn');
    if (presBtn) {
      presBtn.addEventListener('click', () => setPresentationMode(!state.presentationMode));
    }
    const exitPresBtn = document.getElementById('exitPresentationBtn');
    if (exitPresBtn) {
      exitPresBtn.addEventListener('click', () => setPresentationMode(false));
    }

    document.getElementById('refreshDataBtn').addEventListener('click', async () => {
      try {
        await refreshSnapshot(true);
        CiseUI.showToast('Đã đồng bộ dữ liệu mới nhất.');
      } catch (err) {
        if (!state.speakers.length) {
          showBootError(err);
        }
        CiseUI.showToast(err.message, true);
      }
    });

    document.getElementById('printReportBtn').addEventListener('click', () => window.print());

    const switchView = (v) => {
      state.view = v;
      toggleMoreSheet(false);
      renderCurrentView();
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    document.querySelectorAll('#sidebarNav [data-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.getAttribute('data-view')));
    });

    document.querySelectorAll('#mobileBottomNav [data-mview]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.getAttribute('data-mview')));
    });

    const moreBtn = document.getElementById('mobileMoreBtn');
    if (moreBtn) moreBtn.addEventListener('click', () => toggleMoreSheet(true));

    const closeSheetBtn = document.getElementById('closeMoreSheetBtn');
    if (closeSheetBtn) closeSheetBtn.addEventListener('click', () => toggleMoreSheet(false));

    const moreSheet = document.getElementById('mobileMoreSheet');
    if (moreSheet) {
      moreSheet.addEventListener('click', (e) => {
        if (e.target === moreSheet) toggleMoreSheet(false);
      });
    }

    document.querySelectorAll('[data-sheet-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.getAttribute('data-sheet-view')));
    });

    const sheetPrintBtn = document.getElementById('sheetPrintBtn');
    if (sheetPrintBtn) {
      sheetPrintBtn.addEventListener('click', () => {
        toggleMoreSheet(false);
        window.print();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const modalOpen = !document.getElementById('speakerModalBackdrop').classList.contains('hidden');
      if (modalOpen) return; // handled by CiseModal
      if (moreSheet && !moreSheet.classList.contains('hidden')) {
        toggleMoreSheet(false);
        return;
      }
      if (state.presentationMode) {
        setPresentationMode(false);
      }
    });

    try {
      await refreshSnapshot(true);
      showAppShell();
      return;
    } catch (err) {
      if (err && (err.status === 401 || err.status === 403)) {
        CiseAPI.clearSession();
        try {
          await refreshSnapshot(true);
          showAppShell();
          return;
        } catch (err2) {
          if (err2 && (err2.status === 401 || err2.status === 403)) {
            showLoginScreen();
            return;
          }
          showBootError(err2);
          return;
        }
      }
      showBootError(err);
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})(window);
