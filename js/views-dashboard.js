/* View 1: Track 2 Editorial Dashboard — Asymmetric Hero, KPI Strip, Collapsible Charts & Thẻ/Bảng Toggle */
(function (global) {
  'use strict';

  let regionChart = null;
  let progressChart = null;
  let chartJsPromise = null;

  function ensureChartJs() {
    if (typeof Chart !== 'undefined') return Promise.resolve();
    if (chartJsPromise) return chartJsPromise;
    chartJsPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      const buildVer = document.documentElement.getAttribute('data-build-ver') || '';
      s.src = buildVer ? `./js/chart.umd.min.js?v=${encodeURIComponent(buildVer)}` : './js/chart.umd.min.js';
      s.onload = () => resolve();
      s.onerror = () => {
        chartJsPromise = null;
        reject(new Error('Không thể tải thư viện biểu đồ Chart.js'));
      };
      document.head.appendChild(s);
    });
    return chartJsPromise;
  }

  function daysUntilConference() {
    const conf = new Date('2027-04-23T08:00:00+07:00');
    const now = new Date();
    return Math.max(Math.ceil((conf.getTime() - now.getTime()) / (1000 * 3600 * 24)), 0);
  }

  function renderChartInstances(confirmed, state) {
    if (typeof Chart === 'undefined') return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const tickColor = isDark ? '#DCE4F2' : '#334155';
    const gridColor = isDark ? 'rgba(203, 213, 225, 0.14)' : 'rgba(226, 221, 211, 0.85)';

    const usCount = confirmed.filter((s) => s.region_group === 'Hoa Kỳ').length;
    const euCount = confirmed.filter((s) => s.region_group === 'Châu Âu').length;
    const jpCount = confirmed.filter((s) => s.region_group === 'Nhật Bản').length;

    if (regionChart) regionChart.destroy();
    const ctx1 = document.getElementById('chartRegion');
    if (ctx1) {
      const regionSlices = [
        { label: 'Hoa Kỳ (UCI / UPMC / MD Anderson / TN / IL)', count: usCount, color: '#1D2357' },
        { label: 'Châu Âu (Đoàn GS. Natzi)', count: euCount, color: '#9A742B' },
        { label: 'Nhật Bản (JFCR / Tokyo)', count: jpCount, color: '#556275' },
      ].filter((r) => r.count > 0);
      regionChart = new Chart(ctx1, {
        type: 'doughnut',
        data: {
          labels: regionSlices.map((r) => r.label),
          datasets: [{
            data: regionSlices.map((r) => r.count),
            backgroundColor: regionSlices.map((r) => r.color),
            borderColor: isDark ? '#131A33' : '#FFFFFF',
            borderWidth: 2,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'right',
              labels: { color: tickColor, boxWidth: 12, font: { size: 12 } },
            },
          },
        },
      });
    }

    if (progressChart) progressChart.destroy();
    const ctx2 = document.getElementById('chartProgress');
    if (ctx2) {
      const invOk = confirmed.filter((s) => s.invitation_status === 'issued').length;
      const withCv = confirmed.filter((s) => s.cv_status === 'completed').length;
      const withPortrait = confirmed.filter((s) => s.portrait_ready).length;
      const withPassportDrive = confirmed.filter((s) => s.passport_on_drive).length;
      const absOk = confirmed.filter((s) =>
        state.sessions.some((ss) => ss.speaker_id === s.id && ss.abstract_status !== 'pending')
      ).length;

      progressChart = new Chart(ctx2, {
        type: 'bar',
        data: {
          labels: ['Thư mời BVBD', 'CV Gốc Đủ', 'Ảnh 2:3', 'Passport Drive', 'Abstract'],
          datasets: [{
            label: 'Số GS đã hoàn tất',
            data: [invOk, withCv, withPortrait, withPassportDrive, absOk],
            backgroundColor: '#1D2357',
            borderRadius: 4,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: {
              beginAtZero: true,
              max: Math.max(confirmed.length, 7),
              ticks: { stepSize: confirmed.length <= 8 ? 1 : 4, color: tickColor },
              grid: { color: gridColor },
            },
            x: { ticks: { color: tickColor }, grid: { display: false } },
          },
          plugins: { legend: { display: false } },
        },
      });
    }
  }

  function getFilteredConfirmed(confirmed, state) {
    const qNorm = CiseUI.removeAccents(state.filters.search || '');
    return confirmed.filter((sp) => {
      if (state.filters.dept !== 'ALL' && sp.hospital_dept_scope !== state.filters.dept) return false;
      if (state.filters.region !== 'ALL' && sp.region_group !== state.filters.region) return false;
      if (!qNorm) return true;
      const hay = CiseUI.removeAccents(
        `${sp.id} ${sp.full_name} ${sp.salutation_vi} ${sp.affiliation} ${sp.specialty} ${sp.hospital_dept_label} ${sp.coordinator_name} ${sp.country_city}`
      );
      return hay.includes(qNorm);
    });
  }

  function renderSpeakersListOnly(listWrap, countEl, confirmed, state, callbacks, refreshListFn) {
    const filtered = getFilteredConfirmed(confirmed, state);
    if (countEl) {
      countEl.innerHTML = `Hiển thị <strong class="mono-metric">${filtered.length}</strong> / ${confirmed.length} Giáo sư`;
    }
    if (!listWrap) return;

    if (!filtered.length) {
      listWrap.innerHTML = CiseUI.renderEmptyState(
        'Không tìm thấy diễn giả nào phù hợp với bộ lọc hiện tại.',
        'resetDashFilterBtn',
        'Xóa bộ lọc tìm kiếm'
      );
      const resetBtn = document.getElementById('resetDashFilterBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.filters.search = '';
          state.filters.dept = 'ALL';
          state.filters.region = 'ALL';
          renderDashboard(document.getElementById('viewContainer'), state, callbacks);
        });
      }
      return;
    }

    if (state.dashViewMode === 'table') {
      listWrap.innerHTML = `
        <div class="table-scroll-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Giáo sư &amp; Đơn vị</th>
                <th>Khoa phụ trách &amp; Đầu mối</th>
                <th>Thư mời</th>
                <th>CV / Ảnh / Passport</th>
                <th>E-Visa</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map((sp) => {
                const lg = state.logistics[sp.id] || {};
                return `
                  <tr>
                    <td class="mono-metric"><strong>${CiseUI.esc(sp.id)}</strong><br/><span class="muted-note">TM ${CiseUI.esc(sp.drive_seq)}</span></td>
                    <td>
                      <strong>${CiseUI.esc(CiseUI.fullSpeakerTitle(sp))}</strong><br/>
                      <span class="muted-note">${CiseUI.esc(sp.affiliation)}</span>
                    </td>
                    <td>${CiseUI.esc(CiseUI.deptName(sp.hospital_dept_label))}<br/><span class="muted-note">${CiseUI.esc(sp.coordinator_name)}</span></td>
                    <td>${CiseUI.getBadge(CiseUI.INVITE_LABELS, sp.invitation_status)}</td>
                    <td>
                      ${CiseUI.getBadge(CiseUI.CV_LABELS, sp.cv_status)}
                      <div style="margin-top:4px;display:flex;gap:4px;flex-wrap:wrap;">
                        <span class="badge ${sp.portrait_ready ? 'badge-green' : 'badge-amber'}">${sp.portrait_ready ? '2:3 OK' : 'Thiếu 2:3'}</span>
                        <span class="badge ${sp.passport_on_drive ? 'badge-green' : 'badge-amber'}">${sp.passport_on_drive ? 'Passport Drive' : 'Chờ Passport'}</span>
                      </div>
                    </td>
                    <td>${CiseUI.getBadge(CiseUI.VISA_LABELS, lg.visa_status || 'pending_apply')}</td>
                    <td>
                      <button type="button" class="btn btn-sm btn-primary" data-open-speaker="${CiseUI.esc(sp.id)}">Hồ sơ</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>`;
    } else {
      listWrap.innerHTML = `
        <div class="speakers-grid">
          ${filtered.map((sp) => {
            const lg = state.logistics[sp.id] || {};
            const rd = CiseUI.computeSpeakerReadiness(sp, lg);
            const isViewer = state.user && state.user.role === 'viewer';
            return `
              <article class="speaker-entry" data-speaker-id="${CiseUI.esc(sp.id)}">
                <div class="speaker-main">
                  ${CiseUI.renderPortraitHtml(sp)}
                  <div class="speaker-info">
                    <div class="spk-meta">${CiseUI.esc(sp.id)} · TM ${CiseUI.esc(sp.drive_seq)} · ${CiseUI.esc(sp.region_group)}</div>
                    <h3 class="spk-name">${CiseUI.esc(CiseUI.fullSpeakerTitle(sp))}</h3>
                    <div class="spk-affil">${CiseUI.esc(sp.specialty)} · ${CiseUI.esc(sp.affiliation)}</div>
                    <div class="spk-dept">${CiseUI.esc(CiseUI.deptName(sp.hospital_dept_label))} · Đầu mối: ${CiseUI.esc(sp.coordinator_name)}</div>
                  </div>
                </div>
                <div class="spk-status-row">
                  <span class="badge ${rd.nextBadge[1]}">${CiseUI.esc(rd.nextBadge[0])}</span>
                  <div class="progress-dots" role="list" aria-label="Tiến độ 4 trục hồ sơ">
                    ${rd.steps.map((st) => `
                      <span class="pdot pdot-${st.state}" role="listitem" title="${CiseUI.esc(st.label)}: ${CiseUI.esc(st.desc)}">
                        <span class="pdot-mark" aria-hidden="true"></span>
                        <span class="pdot-label">${CiseUI.esc(st.label)}</span>
                        <span class="sr-only">: ${CiseUI.esc(st.desc)}</span>
                      </span>
                    `).join('')}
                  </div>
                </div>
                <div class="speaker-foot">
                  <button type="button" class="btn btn-sm btn-primary" data-open-speaker="${CiseUI.esc(sp.id)}">${sp.can_edit ? 'Mở hồ sơ' : 'Xem hồ sơ'}</button>
                  ${!isViewer ? `<button type="button" class="btn btn-sm internal-only" data-copy-zalo-spk="${CiseUI.esc(sp.id)}">Copy Zalo</button>` : ''}
                </div>
              </article>
            `;
          }).join('')}
        </div>`;
    }

    listWrap.querySelectorAll('[data-open-speaker]').forEach((btn) => {
      btn.addEventListener('click', () => callbacks.onOpenSpeaker(btn.getAttribute('data-open-speaker')));
    });

    listWrap.querySelectorAll('[data-copy-zalo-spk]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const spkId = btn.getAttribute('data-copy-zalo-spk');
        const sp = state.speakers.find((x) => x.id === spkId);
        if (!sp) return;
        const msg = CiseZalo.buildSingleSpeakerZalo(sp, state.logistics, state.sessions);
        const ok = await CiseUI.copyText(msg);
        CiseUI.showToast(ok ? `Đã sao chép thông tin Zalo của ${sp.full_name}` : 'Không thể truy cập clipboard.', !ok);
      });
    });
  }

  function renderDashboard(container, state, callbacks) {
    const isTq1 = state.scopeMode === 'tq1';
    const confirmed = state.speakers.filter((s) => s.confirmation_status === 'confirmed');
    const pending = state.speakers.filter((s) => s.confirmation_status === 'pending');

    const withCv = confirmed.filter((s) => s.cv_status === 'completed').length;
    const withPassportDrive = confirmed.filter((s) => s.passport_on_drive).length;
    const withPortrait = confirmed.filter((s) => s.portrait_ready).length;
    const withInviteIssued = confirmed.filter((s) => s.invitation_status === 'issued').length;
    const travelDone = confirmed.filter((s) => (state.logistics[s.id] || {}).flight_outbound).length;
    const fullDossier = confirmed.filter((s) => s.cv_status === 'completed' && s.invitation_status === 'issued').length;
    const needInviteFix = confirmed.filter((s) => s.invitation_status === 'needs_reissue' || s.invitation_status === 'pending_issue').length;

    const usCount = confirmed.filter((s) => s.region_group === 'Hoa Kỳ').length;
    const euCount = confirmed.filter((s) => s.region_group === 'Châu Âu').length;
    const jpCount = confirmed.filter((s) => s.region_group === 'Nhật Bản').length;

    const regionSummaryParts = [];
    if (usCount > 0) regionSummaryParts.push(`Hoa Kỳ ${usCount}`);
    if (euCount > 0) regionSummaryParts.push(`Châu Âu ${euCount}`);
    if (jpCount > 0) regionSummaryParts.push(`Nhật Bản ${jpCount}`);
    const regionSummaryText = regionSummaryParts.join(' · ') || '—';

    const inviteNote = needInviteFix === 0
      ? (isTq1 ? 'BTC đã gửi đủ toàn bộ đoàn' : 'BTC đã gửi đủ toàn bộ GS xác nhận')
      : `${needInviteFix} GS cần xuất mới hoặc xuất lại`;

    const pendingNames = pending.length
      ? pending.map((s) => String(s.full_name || '').trim().split(/\s+/).slice(-1)[0]).join(', ')
      : 'Đã xác nhận đủ toàn bộ';

    const deptScopes = [
      ['ALL', `Tất cả khoa (${confirmed.length})`],
      ['TQ1AB', 'Khối TQ1'],
      ['PTTMM', 'Tim Mạch máu'],
      ['TQ2A', 'Gan Mật Tụy'],
      ['TQ2B', 'U Gan'],
      ['GMHS', 'Gây mê HS'],
      ['NSTH', 'Nội soi TH'],
      ['UNGBUOU', 'Ung bướu'],
    ];

    const regionTabs = [
      ['ALL', 'Mọi khu vực'],
      ...(usCount > 0 ? [['Hoa Kỳ', `Hoa Kỳ (${usCount})`]] : []),
      ...(euCount > 0 ? [['Châu Âu', `Châu Âu (${euCount})`]] : []),
      ...(jpCount > 0 ? [['Nhật Bản', `Nhật Bản (${jpCount})`]] : []),
    ];

    const heroHeadline = isTq1
      ? 'Điều hành Đoàn Giáo sư Quốc tế — TS.BSCKII. Nguyễn Phú Hữu'
      : 'Điều hành Đoàn Giáo sư Quốc tế Khối Ngoại Tổng Quát';
    const heroSub = isTq1
      ? 'Tập trung theo dõi 07 Giáo sư Quốc tế Khối TQ1 (Thư mời chính thức BVBD, hồ sơ 5 tệp, lịch phiên báo cáo &amp; lưu trú The Reverie Saigon).'
      : 'Trung tâm điều phối hồ sơ 5 tệp, thư mời Bệnh viện Bình Dân, lịch phiên báo cáo và tác nghiệp hiện trường tại JW Marriott Hotel &amp; Suites Saigon.';
    const sectionHeading = isTq1
      ? `Đoàn Giáo sư Quốc tế — TS.BSCKII. Nguyễn Phú Hữu (${confirmed.length})`
      : `Danh sách Giáo sư Quốc tế (${confirmed.length})`;

    const isChartsOpen = Boolean(state.chartsOpen);
    const mode = state.dashViewMode === 'table' ? 'table' : 'cards';
    state.dashViewMode = mode;

    container.innerHTML = `
      <section class="editorial-hero" aria-label="Tổng quan hội nghị CISE 2027">
        <div>
          <div class="hero-eyebrow">Đại Hội Khoa Học Thường Niên BVBD Lần Thứ 22 · 23–24/04/2027</div>
          <h1 class="hero-headline">${heroHeadline}</h1>
          <p class="hero-sub">${heroSub}</p>
          <div class="hero-meta-strip">
            <span class="hero-meta-item">Địa điểm: <strong>JW Marriott Hotel &amp; Suites Saigon</strong></span>
            <span class="hero-meta-item">Đếm ngược: <strong class="mono-metric">Còn ${daysUntilConference()} ngày</strong></span>
          </div>
        </div>

        <div class="kpi-strip">
          <div class="kpi-cell">
            <div class="kpi-label">${isTq1 ? 'Giáo sư đoàn TS. Hữu' : 'Giáo sư đã xác nhận'}</div>
            <div class="kpi-val">${confirmed.length} <small>/ ${isTq1 ? `${confirmed.length} xác nhận` : `${confirmed.length + pending.length} tổng`}</small></div>
            <div class="kpi-note">${CiseUI.esc(regionSummaryText)}</div>
          </div>
          <div class="kpi-cell">
            <div class="kpi-label">Thư mời chính thức BVBD</div>
            <div class="kpi-val">${withInviteIssued} <small>/ ${confirmed.length} đã gửi</small></div>
            <div class="kpi-note">${CiseUI.esc(inviteNote)}</div>
          </div>
          <div class="kpi-cell">
            <div class="kpi-label">Hồ sơ 5 tệp Drive</div>
            <div class="kpi-val">${withCv} <small>/ ${confirmed.length} đủ CV</small></div>
            <div class="kpi-note">${withPortrait} ảnh 2:3 · ${withPassportDrive} Hộ chiếu Drive · ${fullDossier} trọn bộ CV + thư mời</div>
          </div>
          ${isTq1 ? `
          <div class="kpi-cell">
            <div class="kpi-label">Lịch bay &amp; Lưu trú</div>
            <div class="kpi-val">${travelDone} <small>/ ${confirmed.length} đã có lịch</small></div>
            <div class="kpi-note">The Reverie Saigon · 23–24/04/2027</div>
          </div>` : `
          <div class="kpi-cell">
            <div class="kpi-label">Nhóm Chờ xác nhận</div>
            <div class="kpi-val">${String(pending.length).padStart(2, '0')} <small>chuyên gia</small></div>
            <div class="kpi-note">${CiseUI.esc(pendingNames)}</div>
          </div>`}
        </div>
      </section>

      <div class="section-bar">
        <h2 class="section-heading">${CiseUI.esc(sectionHeading)}</h2>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          ${CiseUI.renderScopeSwitcherHtml(state)}
          <button id="toggleChartsBtn" type="button" class="btn btn-sm" aria-expanded="${isChartsOpen ? 'true' : 'false'}">
            ${isChartsOpen ? 'Ẩn biểu đồ tiến độ' : 'Xem biểu đồ phân bố &amp; tiến độ'}
          </button>
        </div>
      </div>

      <div id="chartsSection" class="charts-grid ${isChartsOpen ? '' : 'hidden'}">
        <div class="editorial-panel">
          <h3 class="panel-title-sm">Phân bố ${confirmed.length} Giáo sư theo Khu vực</h3>
          <div class="chart-wrap"><canvas id="chartRegion"></canvas></div>
        </div>
        <div class="editorial-panel">
          <h3 class="panel-title-sm">Mức độ hoàn thiện 5 trục hồ sơ (${confirmed.length} GS)</h3>
          <div class="chart-wrap"><canvas id="chartProgress"></canvas></div>
        </div>
      </div>

      <div class="toolbar-editorial">
        <div class="toolbar-top">
          <div class="search-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input id="dashSearchInput" class="input" type="search"
              aria-label="Tìm kiếm Giáo sư theo tên, mã SPK, chuyên khoa hoặc đầu mối"
              value="${CiseUI.esc(state.filters.search)}"
              placeholder="Tìm tên GS, mã SPK, chuyên khoa, đầu mối (gõ không dấu)..." />
          </div>

          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <span id="dashResultCount" class="muted-note"></span>
            <div class="view-switcher" role="group" aria-label="Chuyển kiểu hiển thị">
              <button id="viewModeCards" type="button" class="switch-btn ${mode === 'cards' ? 'active' : ''}" data-dash-mode="cards">Thẻ Editorial</button>
              <button id="viewModeTable" type="button" class="switch-btn ${mode === 'table' ? 'active' : ''}" data-dash-mode="table">Bảng điều hành</button>
            </div>
          </div>
        </div>

        ${!isTq1 ? `
        <div class="chip-row" aria-label="Lọc theo khoa phụ trách">
          ${deptScopes.map(([k, lbl]) => `<button type="button" class="chip-btn ${state.filters.dept === k ? 'active' : ''}" data-filter-dept="${k}">${CiseUI.esc(lbl)}</button>`).join('')}
        </div>` : ''}
        <div class="chip-row" aria-label="Lọc theo khu vực">
          ${regionTabs.map(([k, lbl]) => `<button type="button" class="chip-btn ${state.filters.region === k ? 'active' : ''}" data-filter-region="${CiseUI.esc(k)}">${CiseUI.esc(lbl)}</button>`).join('')}
        </div>
      </div>

      <div id="speakersListContainer"></div>
    `;

    const listWrap = document.getElementById('speakersListContainer');
    const countEl = document.getElementById('dashResultCount');

    const updateList = () => renderSpeakersListOnly(listWrap, countEl, confirmed, state, callbacks);
    updateList();

    if (isChartsOpen) {
      ensureChartJs().then(() => renderChartInstances(confirmed, state)).catch((err) => CiseUI.showToast(err.message, true));
    }

    const toggleChartsBtn = document.getElementById('toggleChartsBtn');
    const chartsSection = document.getElementById('chartsSection');
    if (toggleChartsBtn && chartsSection) {
      toggleChartsBtn.addEventListener('click', () => {
        state.chartsOpen = !state.chartsOpen;
        chartsSection.classList.toggle('hidden', !state.chartsOpen);
        toggleChartsBtn.setAttribute('aria-expanded', state.chartsOpen ? 'true' : 'false');
        toggleChartsBtn.textContent = state.chartsOpen ? 'Ẩn biểu đồ tiến độ' : 'Xem biểu đồ phân bố & tiến độ';
        if (state.chartsOpen) {
          ensureChartJs().then(() => renderChartInstances(confirmed, state)).catch((err) => CiseUI.showToast(err.message, true));
        }
      });
    }

    const searchEl = document.getElementById('dashSearchInput');
    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        state.filters.search = e.target.value;
        updateList();
      });
    }

    container.querySelectorAll('[data-dash-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.dashViewMode = btn.getAttribute('data-dash-mode');
        container.querySelectorAll('[data-dash-mode]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-dash-mode') === state.dashViewMode);
        });
        updateList();
      });
    });

    container.querySelectorAll('[data-filter-dept]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.dept = btn.getAttribute('data-filter-dept');
        container.querySelectorAll('[data-filter-dept]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-filter-dept') === state.filters.dept);
        });
        updateList();
      });
    });

    container.querySelectorAll('[data-filter-region]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.region = btn.getAttribute('data-filter-region');
        container.querySelectorAll('[data-filter-region]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-filter-region') === state.filters.region);
        });
        updateList();
      });
    });
  }

  global.CiseDashboardView = {
    renderDashboard,
    renderPortraitHtml: CiseUI.renderPortraitHtml,
  };
})(window);
