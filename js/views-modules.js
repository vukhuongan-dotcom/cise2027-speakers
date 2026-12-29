/* Views 2–7: Hồ sơ & Thư mời | Học thuật | Vé bay & Lưu trú | Hiện trường | Mốc hạn & Zalo | Chờ xác nhận */
(function (global) {
  'use strict';

  function renderDossierView(container, state, callbacks) {
    const confirmed = state.speakers.filter((s) => s.confirmation_status === 'confirmed');
    container.innerHTML = `
      <div class="section-bar">
        <h1 class="section-heading">Bảng đối soát Hồ sơ 5 tệp &amp; Thư mời BVBD (${confirmed.length} GS)</h1>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          ${CiseUI.renderScopeSwitcherHtml(state)}
          <span class="muted-note">Zero-Passport: Không lưu file hộ chiếu trên máy chủ Web</span>
        </div>
      </div>
      <div class="alert-box alert-navy">
        Cấu trúc chuẩn <strong>02. GS. Rami Lutfi</strong>: Mỗi thư mục <code>01..${String(confirmed.length).padStart(2, '0')}</code> trên Google Drive giữ phẳng 5 tệp (CV gốc, Passport gốc [chỉ tại Drive], Portrait 2:3, Tóm tắt CV DOCX/PDF).
      </div>
      <div class="table-scroll-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>STT Drive</th>
              <th>Mã</th>
              <th>Giáo sư</th>
              <th>Khoa &amp; Đầu mối</th>
              <th>Thư mời BVBD</th>
              <th>CV / Tóm tắt</th>
              <th>Ảnh 2:3</th>
              <th>Hộ chiếu (Drive)</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${confirmed.map((sp) => `
              <tr>
                <td class="mono-metric"><strong>${CiseUI.esc(sp.drive_seq)}</strong></td>
                <td class="mono-metric">${CiseUI.esc(sp.id)}</td>
                <td>
                  <strong>${CiseUI.esc(CiseUI.fullSpeakerTitle(sp))}</strong><br/>
                  <span class="muted-note">Drive: ${CiseUI.esc(sp.drive_folder_name)}</span>
                </td>
                <td>${CiseUI.esc(CiseUI.deptName(sp.hospital_dept_label))}<br/><span class="muted-note">${CiseUI.esc(sp.coordinator_name)}</span></td>
                <td>
                  ${CiseUI.getBadge(CiseUI.INVITE_LABELS, sp.invitation_status)}
                  <div class="muted-note" style="margin-top:3px;">${CiseUI.esc(sp.invitation_pdf || 'Chưa có file PDF')}</div>
                </td>
                <td>${CiseUI.getBadge(CiseUI.CV_LABELS, sp.cv_status)}</td>
                <td><span class="badge ${sp.portrait_ready ? 'badge-green' : 'badge-amber'}">${sp.portrait_ready ? 'Đã có 2:3' : 'Chưa có'}</span></td>
                <td><span class="badge ${sp.passport_on_drive ? 'badge-green' : 'badge-amber'}">${sp.passport_on_drive ? 'Đã lưu Drive' : 'Chưa nộp'}</span></td>
                <td><button type="button" class="btn btn-sm btn-primary" data-open-speaker="${CiseUI.esc(sp.id)}">${sp.can_edit ? 'Mở hồ sơ' : 'Xem hồ sơ'}</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    container.querySelectorAll('[data-open-speaker]').forEach((b) => {
      b.addEventListener('click', () => callbacks.onOpenSpeaker(b.getAttribute('data-open-speaker'), 'profile'));
    });
  }

  function detectConflicts(sessions) {
    const conflicts = new Set();
    for (let i = 0; i < sessions.length; i += 1) {
      for (let j = i + 1; j < sessions.length; j += 1) {
        const a = sessions[i];
        const b = sessions[j];
        if (!a.slot_start || !a.slot_end || !b.slot_start || !b.slot_end) continue;
        const overlap = a.slot_start < b.slot_end && b.slot_start < a.slot_end;
        if (!overlap) continue;
        if (a.speaker_id === b.speaker_id || (a.room_name && a.room_name === b.room_name)) {
          conflicts.add(a.id);
          conflicts.add(b.id);
        }
      }
    }
    return conflicts;
  }

  function renderAcademicView(container, state, callbacks) {
    const confirmedMap = new Map(state.speakers.filter((s) => s.confirmation_status === 'confirmed').map((s) => [s.id, s]));
    const activeSessions = state.sessions.filter((ss) => confirmedMap.has(ss.speaker_id));
    const conflicts = detectConflicts(activeSessions);
    const hidePlaceholder = state.user.role === 'viewer' || Boolean(state.presentationMode);

    container.innerHTML = `
      <div class="section-bar">
        <h1 class="section-heading">Danh mục Bài báo cáo &amp; Lịch phiên JW Marriott (${activeSessions.length} bài)</h1>
        ${CiseUI.renderScopeSwitcherHtml(state)}
      </div>
      ${conflicts.size ? `<div class="alert-box alert-red">Phát hiện ${conflicts.size} phiên báo cáo bị trùng khung giờ diễn giả hoặc trùng hội trường — vui lòng rà soát bên dưới.</div>` : `<div class="alert-box alert-navy">Hạn nộp Abstract Quốc tế ưu tiên: <strong>31/01/2027</strong>. Hệ thống tự động kiểm tra trùng giờ &amp; hội trường.</div>`}
      ${activeSessions.length ? `
        <div class="table-scroll-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>GS / Mã</th>
                <th>Phân ban &amp; Vai trò</th>
                <th>Tiêu đề bài báo cáo (EN / VI)</th>
                <th>Abstract &amp; Slide</th>
                <th>Phòng &amp; Khung giờ</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${activeSessions.map((ss) => {
                const sp = confirmedMap.get(ss.speaker_id);
                const isConflict = conflicts.has(ss.id);
                return `
                  <tr>
                    <td>
                      <strong>${CiseUI.esc(CiseUI.fullSpeakerTitle(sp))}</strong><br/>
                      <span class="badge badge-slate mono-metric">${CiseUI.esc(sp.id)}</span>
                    </td>
                    <td>
                      <strong>${CiseUI.esc(ss.session_track)}</strong><br/>
                      <span class="badge badge-navy">${CiseUI.esc(ss.role_type)}</span>
                    </td>
                    <td>
                      <div>${CiseUI.esc(CiseUI.displayTalkTitle(ss.talk_title_en, hidePlaceholder))}</div>
                      <div class="muted-note">${CiseUI.esc(CiseUI.displayTalkTitle(ss.talk_title_vi, hidePlaceholder))}</div>
                      ${isConflict ? `<div class="badge badge-red" style="margin-top:4px;">Trùng khung giờ / phòng!</div>` : ''}
                    </td>
                    <td>
                      ${CiseUI.getBadge(CiseUI.ABSTRACT_LABELS, ss.abstract_status)}
                      <div style="margin-top:4px;">${CiseUI.getBadge(CiseUI.SLIDE_LABELS, ss.slides_status)}</div>
                    </td>
                    <td class="mono-metric">
                      <div>${CiseUI.esc(ss.room_name || 'Chưa chốt')}</div>
                      <div class="muted-note">${CiseUI.esc(ss.slot_start.replace('T', ' '))} → ${CiseUI.esc((ss.slot_end || '').slice(11))}</div>
                    </td>
                    <td><button type="button" class="btn btn-sm btn-primary" data-open-speaker="${CiseUI.esc(sp.id)}">${sp.can_edit ? 'Sửa phiên' : 'Xem phiên'}</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>` : CiseUI.renderEmptyState('Chưa có bài báo cáo nào được ghi nhận.')}
    `;
    container.querySelectorAll('[data-open-speaker]').forEach((b) => {
      b.addEventListener('click', () => callbacks.onOpenSpeaker(b.getAttribute('data-open-speaker'), 'sessions'));
    });
  }

  function renderTravelView(container, state, callbacks) {
    const confirmed = state.speakers.filter((s) => s.confirmation_status === 'confirmed');
    const isAdmin = state.user.role === 'admin';
    const restrictedMap = state.restrictedAdmin || {};

    container.innerHTML = `
      <div class="section-bar">
        <h1 class="section-heading">Vé máy bay, E-Visa, Khách sạn &amp; Chế độ ăn (${confirmed.length} GS)</h1>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          ${CiseUI.renderScopeSwitcherHtml(state)}
          <span class="muted-note">${isAdmin ? 'Chế độ Admin: Hiển thị báo giá &amp; mã đặt chỗ' : 'Chế độ Đầu mối/BGĐ: Ẩn trường tài chính &amp; PNR'}</span>
        </div>
      </div>
      <div class="table-scroll-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>GS</th>
              <th>E-Visa</th>
              <th>Chuyến bay Khứ hồi</th>
              <th>Lưu trú (The Reverie Saigon)</th>
              <th>Ăn uống / Thẻ bay</th>
              ${isAdmin ? '<th class="internal-only">Báo giá &amp; PNR (Admin)</th>' : ''}
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${confirmed.map((sp) => {
              const lg = state.logistics[sp.id] || {};
              const rs = restrictedMap[sp.id] || {};
              return `
                <tr>
                  <td><strong>${CiseUI.esc(CiseUI.fullSpeakerTitle(sp))}</strong><br/><span class="muted-note">${CiseUI.esc(sp.country_city)}</span></td>
                  <td>${CiseUI.getBadge(CiseUI.VISA_LABELS, lg.visa_status)}</td>
                  <td>
                    <div><strong>Đến:</strong> ${CiseUI.esc(lg.flight_outbound || 'Chưa cập nhật')}</div>
                    <div class="muted-note"><strong>Đi:</strong> ${CiseUI.esc(lg.flight_inbound || 'Chưa cập nhật')}</div>
                  </td>
                  <td>${CiseUI.esc(lg.hotel_name || 'The Reverie Saigon')} · <strong class="mono-metric">${CiseUI.esc(lg.hotel_nights || 0)} đêm</strong></td>
                  <td>
                    <div>${CiseUI.esc(lg.dietary_note || 'Bình thường')}</div>
                    <div class="muted-note">${CiseUI.esc(lg.loyalty_note || '')}</div>
                  </td>
                  ${isAdmin ? `<td class="mono-metric internal-only"><div>${CiseUI.esc(CiseUI.formatVnd(rs.ticket_quote_vnd))}</div><div class="muted-note">${CiseUI.esc(rs.ticket_pnr || '')}</div></td>` : ''}
                  <td><button type="button" class="btn btn-sm btn-primary" data-open-speaker="${CiseUI.esc(sp.id)}">${sp.can_edit ? 'Cập nhật' : 'Xem'}</button></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
    container.querySelectorAll('[data-open-speaker]').forEach((b) => {
      b.addEventListener('click', () => callbacks.onOpenSpeaker(b.getAttribute('data-open-speaker'), 'logistics'));
    });
  }

  function renderOnsiteView(container, state, callbacks) {
    const confirmed = state.speakers.filter((s) => s.confirmation_status === 'confirmed');
    const stages = [
      ['ALL', `Tất cả ${confirmed.length} GS`],
      ['arriving_tsn', 'Đón Tân Sơn Nhất'],
      ['at_hotel', 'Tại The Reverie'],
      ['upcoming_talk', 'Sắp lên bục (2h)'],
      ['completed_departing', 'Chuẩn bị ra sân bay'],
    ];
    const selStage = state.filters.onsiteStage || 'ALL';
    const hidePlaceholder = state.user.role === 'viewer' || Boolean(state.presentationMode);
    const items = confirmed.filter((sp) => {
      const lg = state.logistics[sp.id] || {};
      return selStage === 'ALL' || (lg.onsite_stage || 'pre_arrival') === selStage;
    });

    container.innerHTML = `
      <div class="section-bar">
        <h1 class="section-heading">Tác nghiệp Hiện trường JW Marriott &amp; Tân Sơn Nhất (20–25/04/2027)</h1>
        ${CiseUI.renderScopeSwitcherHtml(state)}
      </div>
      <div class="toolbar-editorial">
        <div class="chip-row" aria-label="Lọc giai đoạn hiện trường">
          ${stages.map(([k, lbl]) => `<button type="button" class="chip-btn ${selStage === k ? 'active' : ''}" data-onsite-stage="${k}">${CiseUI.esc(lbl)}</button>`).join('')}
        </div>
      </div>
      ${items.length ? `
        <div class="speakers-grid">
          ${items.map((sp) => {
            const lg = state.logistics[sp.id] || {};
            const mySess = state.sessions.filter((ss) => ss.speaker_id === sp.id);
            const nextSess = mySess[0];
            return `
              <article class="speaker-entry">
                <div class="speaker-main">
                  ${CiseUI.renderPortraitHtml(sp)}
                  <div class="speaker-info">
                    <div class="spk-meta">${CiseUI.esc(sp.id)}</div>
                    <h2 class="spk-name">${CiseUI.esc(CiseUI.fullSpeakerTitle(sp))}</h2>
                    <div style="margin-bottom:5px;">${CiseUI.getBadge(CiseUI.ONSITE_LABELS, lg.onsite_stage || 'pre_arrival')}</div>
                    <div class="spk-affil"><strong>BS tháp tùng:</strong> ${CiseUI.esc(lg.liaison_doctor || 'Chưa phân công')}</div>
                    <div class="spk-dept"><strong>Xe đón TSN:</strong> ${CiseUI.esc(lg.driver_name || 'Chưa gán xe')} · ${CiseUI.getBadge(CiseUI.PICKUP_LABELS, lg.airport_pickup_status)}</div>
                  </div>
                </div>
                ${nextSess ? `<div class="kv-item">
                  <strong>Phiên tới:</strong> ${CiseUI.esc(nextSess.room_name)} · <span class="mono-metric">${CiseUI.esc((nextSess.slot_start || '').replace('T', ' '))}</span><br/>
                  <span class="muted-note">${CiseUI.esc(CiseUI.displayTalkTitle(nextSess.talk_title_en, hidePlaceholder))}</span>
                </div>` : ''}
                <div class="speaker-foot">
                  ${lg.liaison_phone ? `<a class="btn btn-sm btn-primary" href="tel:${CiseUI.esc(lg.liaison_phone)}">Gọi BS tháp tùng</a>` : ''}
                  ${lg.driver_phone ? `<a class="btn btn-sm" href="tel:${CiseUI.esc(lg.driver_phone)}">Gọi Tài xế</a>` : ''}
                  ${sp.can_edit ? `<button type="button" class="btn btn-sm" data-quick-stage="${CiseUI.esc(sp.id)}">Đổi trạng thái</button>` : ''}
                </div>
              </article>
            `;
          }).join('')}
        </div>` : CiseUI.renderEmptyState('Không có Giáo sư nào trong giai đoạn hiện trường đã chọn.', 'resetOnsiteBtn', 'Xem tất cả giai đoạn')}
    `;

    const resetOnsite = document.getElementById('resetOnsiteBtn');
    if (resetOnsite) {
      resetOnsite.addEventListener('click', () => {
        state.filters.onsiteStage = 'ALL';
        renderOnsiteView(container, state, callbacks);
      });
    }

    container.querySelectorAll('[data-onsite-stage]').forEach((b) => {
      b.addEventListener('click', () => {
        state.filters.onsiteStage = b.getAttribute('data-onsite-stage');
        renderOnsiteView(container, state, callbacks);
      });
    });

    container.querySelectorAll('[data-quick-stage]').forEach((b) => {
      b.addEventListener('click', () => callbacks.onOpenSpeaker(b.getAttribute('data-quick-stage'), 'logistics'));
    });
  }

  function renderMilestonesView(container, state, callbacks) {
    const deptGroups = new Map();
    state.speakers
      .filter((s) => s.confirmation_status === 'confirmed')
      .forEach((sp) => {
        if (!deptGroups.has(sp.hospital_dept_scope)) {
          deptGroups.set(sp.hospital_dept_scope, {
            scope: sp.hospital_dept_scope,
            label: sp.hospital_dept_label,
            coordinator: sp.coordinator_name,
            count: 0,
          });
        }
        deptGroups.get(sp.hospital_dept_scope).count += 1;
      });

    const isViewer = state.user.role === 'viewer';
    const spMap = new Map(state.speakers.map((s) => [s.id, s]));
    const activeMs = state.milestones.filter((m) => {
      const sp = spMap.get(m.speaker_id);
      return sp && sp.confirmation_status === 'confirmed';
    });

    container.innerHTML = `
      ${!isViewer ? `
      <div class="editorial-panel internal-only">
        <div class="section-bar" style="margin-bottom:10px;">
          <h2 class="panel-title-sm" style="margin:0;">Nhắc việc nhanh 1 chạm qua Zalo theo từng Khoa đầu mối</h2>
        </div>
        <div class="chip-row">
          ${Array.from(deptGroups.values()).map((g) => `
            <button type="button" class="btn btn-primary btn-sm" data-copy-dept-zalo="${CiseUI.esc(g.scope)}">
              Copy tin nhắc Zalo: ${CiseUI.esc(CiseUI.deptName(g.label))} (${g.count} GS)
            </button>
          `).join('')}
        </div>
      </div>` : ''}

      <div class="section-bar">
        <h1 class="section-heading">Bảng cảnh báo mốc hạn tự động (Đỏ / Vàng / Xanh)</h1>
        ${CiseUI.renderScopeSwitcherHtml(state)}
      </div>
      <div class="table-scroll-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>GS</th>
              <th>Mốc công việc</th>
              <th>Hạn chót</th>
              <th>Cảnh báo</th>
              <th>Ghi chú vướng mắc</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${activeMs.map((m) => {
              const sp = spMap.get(m.speaker_id);
              const urg = CiseUI.computeUrgencyTier(m);
              return `
                <tr>
                  <td><strong>${CiseUI.esc(CiseUI.fullSpeakerTitle(sp))}</strong><br/><span class="muted-note">${CiseUI.esc(CiseUI.deptName(sp.hospital_dept_label))}</span></td>
                  <td>${CiseUI.esc(m.label)}</td>
                  <td class="mono-metric">${CiseUI.esc(m.due_date)}</td>
                  <td><span class="badge ${urg.badge}">${CiseUI.esc(urg.label)}</span></td>
                  <td>${CiseUI.esc(m.blocker_note || '—')}</td>
                  <td>
                    ${sp.can_edit && m.status !== 'completed' ? `<button type="button" class="btn btn-sm btn-primary" data-complete-ms="${CiseUI.esc(m.id)}">Đánh dấu Xong</button>` : `<span class="muted-note">${m.status === 'completed' ? 'Đã xong' : 'Chỉ xem'}</span>`}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <div class="section-bar">
        <h2 class="section-heading" style="font-size:18px;">Nhật ký trao đổi gần đây</h2>
      </div>
      <div class="table-scroll-wrap">
        <table class="data-table">
          <thead><tr><th>Thời gian</th><th>GS</th><th>Kênh</th><th>Người ghi</th><th>Nội dung</th></tr></thead>
          <tbody>
            ${state.comms.length ? state.comms.map((c) => {
              const sp = spMap.get(c.speaker_id);
              return `<tr>
                <td class="mono-metric">${CiseUI.esc(c.logged_at.slice(0, 16).replace('T', ' '))}</td>
                <td>${CiseUI.esc(sp ? sp.full_name : c.speaker_id)}</td>
                <td><span class="badge badge-slate">${CiseUI.esc(c.channel)}</span></td>
                <td>${CiseUI.esc(c.author_name)}</td>
                <td>${CiseUI.esc(c.summary)}</td>
              </tr>`;
            }).join('') : '<tr><td colspan="5" class="muted-note">Chưa có nhật ký trao đổi nào.</td></tr>'}
          </tbody>
        </table>
      </div>
    `;

    container.querySelectorAll('[data-copy-dept-zalo]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const scope = btn.getAttribute('data-copy-dept-zalo');
        const info = deptGroups.get(scope);
        const text = CiseZalo.buildDeptZaloReminder(scope, info.label, info.coordinator, state.speakers, state.milestones, state.sessions);
        const ok = await CiseUI.copyText(text);
        CiseUI.showToast(ok ? `Đã sao chép tin nhắc Zalo cho ${info.label}` : 'Không sao chép được clipboard.', !ok);
      });
    });

    container.querySelectorAll('[data-complete-ms]').forEach((btn) => {
      btn.addEventListener('click', () => callbacks.onCompleteMilestone(btn.getAttribute('data-complete-ms')));
    });
  }

  function renderPendingView(container, state, callbacks) {
    const confirmedCount = state.speakers.filter((s) => s.confirmation_status === 'confirmed').length;
    const pending = state.speakers.filter((s) => s.confirmation_status === 'pending');
    const isAdmin = state.user.role === 'admin';
    const nextStart = String(confirmedCount + 1).padStart(2, '0');
    const nextEnd = String(confirmedCount + pending.length).padStart(2, '0');
    container.innerHTML = `
      <div class="section-bar">
        <h1 class="section-heading">Nhóm Giáo sư Chờ xác nhận tham dự (${String(pending.length).padStart(2, '0')} GS)</h1>
        ${CiseUI.renderScopeSwitcherHtml(state)}
      </div>
      <div class="alert-box alert-amber">
        ${pending.length ? `Nhóm <strong>${String(pending.length).padStart(2, '0')} Giáo sư đang chờ xác nhận tham dự</strong>: chưa tạo thư mục <code>${nextStart}..${nextEnd}</code> trên Google Drive. Khi có xác nhận chính thức, Admin bấm <strong>"Xác nhận tham dự"</strong> để chuyển vào danh sách chính thức và cấp số thư mục tiếp theo.` : 'Hiện không còn Giáo sư nào chờ xác nhận.'}
      </div>
      ${pending.length ? `
        <div class="speakers-grid">
          ${pending.map((sp) => `
            <article class="speaker-entry">
              <div class="speaker-main">
                ${CiseUI.renderPortraitHtml(sp)}
                <div class="speaker-info">
                  <div class="spk-meta">${CiseUI.esc(sp.id)} · Chờ xác nhận · ${CiseUI.esc(sp.region_group)}</div>
                  <h2 class="spk-name">${CiseUI.esc(CiseUI.fullSpeakerTitle(sp))}</h2>
                  <div class="spk-affil">${CiseUI.esc(sp.affiliation)}</div>
                  <div class="spk-dept">${CiseUI.esc(CiseUI.deptName(sp.hospital_dept_label))} · ${CiseUI.esc(sp.coordinator_name)}</div>
                </div>
              </div>
              <div class="muted-note">${CiseUI.esc(sp.dossier_summary)}</div>
              <div class="speaker-foot">
                <button type="button" class="btn btn-sm" data-open-speaker="${CiseUI.esc(sp.id)}">Xem chi tiết</button>
                ${isAdmin ? `<button type="button" class="btn btn-sm btn-primary" data-confirm-pending="${CiseUI.esc(sp.id)}">Xác nhận tham dự</button>` : ''}
              </div>
            </article>
          `).join('')}
        </div>` : CiseUI.renderEmptyState('Tất cả Giáo sư đã chuyển sang danh sách xác nhận chính thức.')}
    `;

    container.querySelectorAll('[data-open-speaker]').forEach((b) => {
      b.addEventListener('click', () => callbacks.onOpenSpeaker(b.getAttribute('data-open-speaker'), 'profile'));
    });
    container.querySelectorAll('[data-confirm-pending]').forEach((b) => {
      b.addEventListener('click', () => callbacks.onConfirmPending(b.getAttribute('data-confirm-pending')));
    });
  }

  global.CiseModuleViews = {
    renderDossierView,
    renderAcademicView,
    renderTravelView,
    renderOnsiteView,
    renderMilestonesView,
    renderPendingView,
  };
})(window);
