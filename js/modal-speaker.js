/* Right Slide-Over Dossier Drawer — Cập nhật hồ sơ, RBAC Admin Tab & DLP Upload */
(function (global) {
  'use strict';

  let currentSpkId = null;
  let lastSpkId = null;
  let lastTrigger = null;
  let currentTab = 'profile';
  let currentState = null;
  let onDataChanged = null;

  function closeModal() {
    const bd = document.getElementById('speakerModalBackdrop');
    if (bd) bd.classList.add('hidden');
    const prevTrigger = lastTrigger;
    const prevId = lastSpkId;
    currentSpkId = null;
    lastTrigger = null;
    if (prevTrigger && document.contains(prevTrigger) && typeof prevTrigger.focus === 'function') {
      prevTrigger.focus();
    } else if (prevId) {
      const fallback = document.querySelector(`[data-open-speaker="${CSS.escape(prevId)}"]`);
      if (fallback && typeof fallback.focus === 'function') fallback.focus();
    }
  }

  function renderModalContent() {
    const sp = currentState.speakers.find((s) => s.id === currentSpkId);
    if (!sp) return closeModal();

    const lg = currentState.logistics[sp.id] || {};
    const spSessions = currentState.sessions.filter((s) => s.speaker_id === sp.id);
    const spComms = currentState.comms.filter((c) => c.speaker_id === sp.id);
    const isAdmin = currentState.user.role === 'admin';
    const isViewer = currentState.user.role === 'viewer';
    const hidePlaceholder = isViewer || Boolean(currentState.presentationMode);
    const rs = isAdmin && currentState.restrictedAdmin ? (currentState.restrictedAdmin[sp.id] || {}) : null;

    const headProfile = document.getElementById('modalHeadProfile');
    if (headProfile) {
      headProfile.innerHTML = `
        ${CiseUI.renderPortraitHtml(sp, true)}
        <div style="min-width:0;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
            <span class="badge badge-navy mono-metric">${CiseUI.esc(sp.id)} · Thư mục ${CiseUI.esc(sp.drive_seq)}</span>
            <span class="badge badge-slate">${CiseUI.esc(CiseUI.deptName(sp.hospital_dept_label))}</span>
          </div>
          <h2 id="modalSpeakerTitle" class="drawer-title">${CiseUI.esc(CiseUI.fullSpeakerTitle(sp))}</h2>
          <div class="muted-note">${CiseUI.esc(sp.specialty)} · ${CiseUI.esc(sp.affiliation)}</div>
        </div>`;
    }

    const modalZaloBtn = document.getElementById('modalCopyZaloBtn');
    if (modalZaloBtn) modalZaloBtn.classList.toggle('hidden', isViewer);

    const tabRestrictedBtn = document.getElementById('tabRestrictedBtn');
    if (tabRestrictedBtn) tabRestrictedBtn.classList.toggle('hidden', !isAdmin);

    document.querySelectorAll('#modalTabs [data-mtab]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-mtab') === currentTab);
    });

    const saveBtn = document.getElementById('saveModalBtn');
    const canWriteProfile = sp.can_edit && (currentTab === 'profile' || currentTab === 'logistics' || (currentTab === 'restricted' && isAdmin));
    if (saveBtn) saveBtn.classList.toggle('hidden', !canWriteProfile);

    const body = document.getElementById('modalBody');
    const roAttr = sp.can_edit ? '' : 'disabled';

    if (currentTab === 'profile') {
      body.innerHTML = `
        <div class="dossier-block">
          <h4 class="dossier-block-title">Thông tin danh xưng, đầu mối &amp; hồ sơ 5 tệp</h4>
          <div class="form-grid">
            <div>
              <label class="form-label" for="fSalutationVi">Danh xưng tiếng Việt</label>
              <select id="fSalutationVi" class="form-select" ${roAttr}>
                ${['GS.TS.BS.', 'GS.', 'PGS.TS.BS.', 'TS.BS.', 'BS.'].map((v) => `<option value="${v}" ${sp.salutation_vi === v ? 'selected' : ''}>${v}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="form-label" for="fSalutationEn">Danh xưng tiếng Anh (Thư mời)</label>
              <select id="fSalutationEn" class="form-select" ${roAttr}>
                ${['Prof.', 'Assoc. Prof.', 'Assist. Prof.', 'Dr.'].map((v) => `<option value="${v}" ${sp.salutation_en === v ? 'selected' : ''}>${v}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="form-label" for="fCoordName">Đầu mối phụ trách tại BVBD</label>
              <input id="fCoordName" class="input" type="text" value="${CiseUI.esc(sp.coordinator_name)}" ${roAttr} />
            </div>
            <div>
              <label class="form-label" for="fCoordPhone">SĐT Đầu mối</label>
              <input id="fCoordPhone" class="input" type="text" value="${CiseUI.esc(sp.coordinator_phone)}" ${roAttr} />
            </div>
            <div>
              <label class="form-label" for="fInvStatus">Trạng thái Thư mời chính thức</label>
              <select id="fInvStatus" class="form-select" ${roAttr}>
                <option value="issued" ${sp.invitation_status === 'issued' ? 'selected' : ''}>Đã gửi thư mời chính thức</option>
                <option value="needs_reissue" ${sp.invitation_status === 'needs_reissue' ? 'selected' : ''}>Cần xuất lại PDF theo XLSX mới</option>
                <option value="pending_issue" ${sp.invitation_status === 'pending_issue' ? 'selected' : ''}>Chưa xuất thư mời</option>
                <option value="pending_reply" ${sp.invitation_status === 'pending_reply' ? 'selected' : ''}>Chờ duyệt gửi thư</option>
              </select>
            </div>
            <div>
              <label class="form-label" for="fCvStatus">Tình trạng CV gốc</label>
              <select id="fCvStatus" class="form-select" ${roAttr}>
                <option value="completed" ${sp.cv_status === 'completed' ? 'selected' : ''}>Đủ CV gốc &amp; Tóm tắt tiếng Việt</option>
                <option value="bio_only" ${sp.cv_status === 'bio_only' ? 'selected' : ''}>Mới có Bio ngắn (thiếu CV)</option>
                <option value="missing" ${sp.cv_status === 'missing' ? 'selected' : ''}>Chưa có CV</option>
              </select>
            </div>
            <div>
              <label class="form-label" style="display:flex;align-items:center;gap:8px;cursor:pointer;min-height:44px;">
                <input id="fPassportDrive" type="checkbox" ${sp.passport_on_drive ? 'checked' : ''} ${roAttr} />
                <span>Đã có bản scan Hộ chiếu tại Google Drive (${CiseUI.esc(sp.drive_folder_name)})</span>
              </label>
            </div>
            <div>
              <label class="form-label" style="display:flex;align-items:center;gap:8px;cursor:pointer;min-height:44px;">
                <input id="fPortraitReady" type="checkbox" ${sp.portrait_ready ? 'checked' : ''} ${roAttr} />
                <span>Đã chuẩn hóa Ảnh chân dung tỷ lệ 2:3</span>
              </label>
            </div>
            <div class="form-span-2">
              <label class="form-label" for="fDossierSummary">Tóm tắt tình trạng hồ sơ (Không nhập số hộ chiếu / CCCD)</label>
              <textarea id="fDossierSummary" class="textarea" ${roAttr}>${CiseUI.esc(sp.dossier_summary)}</textarea>
            </div>
          </div>
        </div>
        ${sp.can_edit ? `
        <div class="dossier-block">
          <h4 class="dossier-block-title">Tải lên Ảnh chân dung 2:3 (JPG/PNG &le; 2 MB)</h4>
          <p class="muted-note" style="margin:0 0 10px;">Tự động chặn DLP Zero-Passport nếu tên tệp chứa từ khóa hộ chiếu.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <input id="fPortraitFile" type="file" accept=".jpg,.jpeg,.png" class="input" style="max-width:360px;" aria-label="Chọn tệp ảnh chân dung 2:3 (JPG hoặc PNG)" />
            <button id="uploadPortraitBtn" type="button" class="btn btn-sm btn-primary">Tải ảnh lên</button>
          </div>
        </div>` : ''}
      `;

      const upBtn = document.getElementById('uploadPortraitBtn');
      if (upBtn) {
        upBtn.addEventListener('click', async () => {
          const inp = document.getElementById('fPortraitFile');
          if (!inp || !inp.files || !inp.files[0]) {
            CiseUI.showToast('Vui lòng chọn tệp ảnh JPG hoặc PNG.', true);
            return;
          }
          const fd = new FormData();
          fd.append('file', inp.files[0]);
          try {
            await CiseAPI.uploadPortrait(sp.id, fd);
            CiseUI.showToast('Đã cập nhật ảnh chân dung 2:3 thành công.');
            await onDataChanged();
            renderModalContent();
          } catch (err) {
            CiseUI.showToast(err.message, true);
          }
        });
      }
    } else if (currentTab === 'logistics') {
      body.innerHTML = `
        <div class="dossier-block">
          <h4 class="dossier-block-title">Chuyến bay, E-Visa, Khách sạn The Reverie Saigon &amp; Tháp tùng</h4>
          <div class="form-grid">
            <div>
              <label class="form-label" for="lVisaStatus">Trạng thái E-Visa Việt Nam</label>
              <select id="lVisaStatus" class="form-select" ${roAttr}>
                <option value="approved" ${lg.visa_status === 'approved' ? 'selected' : ''}>Đã có E-visa</option>
                <option value="exempt_or_verify" ${lg.visa_status === 'exempt_or_verify' ? 'selected' : ''}>Miễn / Cần rà soát quy định</option>
                <option value="pending_apply" ${lg.visa_status === 'pending_apply' ? 'selected' : ''}>Chưa nộp E-visa</option>
                <option value="not_applicable" ${lg.visa_status === 'not_applicable' ? 'selected' : ''}>Chưa áp dụng</option>
              </select>
            </div>
            <div>
              <label class="form-label" for="lOnsiteStage">Giai đoạn Hiện trường (20–25/04/2027)</label>
              <select id="lOnsiteStage" class="form-select" ${roAttr}>
                <option value="pre_arrival" ${lg.onsite_stage === 'pre_arrival' ? 'selected' : ''}>Chuẩn bị trước hội nghị</option>
                <option value="arriving_tsn" ${lg.onsite_stage === 'arriving_tsn' ? 'selected' : ''}>Sắp đáp / Đón Tân Sơn Nhất</option>
                <option value="at_hotel" ${lg.onsite_stage === 'at_hotel' ? 'selected' : ''}>Đang lưu trú The Reverie Saigon</option>
                <option value="upcoming_talk" ${lg.onsite_stage === 'upcoming_talk' ? 'selected' : ''}>Sắp lên bục trong 2 giờ</option>
                <option value="completed_departing" ${lg.onsite_stage === 'completed_departing' ? 'selected' : ''}>Đã báo cáo / Chuẩn bị ra sân bay</option>
              </select>
            </div>
            <div>
              <label class="form-label" for="lFlightOut">Chuyến bay Đến (Tân Sơn Nhất)</label>
              <input id="lFlightOut" class="input" type="text" value="${CiseUI.esc(lg.flight_outbound)}" ${roAttr} />
            </div>
            <div>
              <label class="form-label" for="lFlightIn">Chuyến bay Về</label>
              <input id="lFlightIn" class="input" type="text" value="${CiseUI.esc(lg.flight_inbound)}" ${roAttr} />
            </div>
            <div>
              <label class="form-label" for="lHotelName">Khách sạn lưu trú</label>
              <input id="lHotelName" class="input" type="text" value="${CiseUI.esc(lg.hotel_name)}" ${roAttr} />
            </div>
            <div>
              <label class="form-label" for="lHotelNights">Số đêm khách sạn</label>
              <input id="lHotelNights" class="input" type="number" min="0" max="14" value="${CiseUI.esc(lg.hotel_nights || 0)}" ${roAttr} />
            </div>
            <div>
              <label class="form-label" for="lLiaisonDoc">Bác sĩ tháp tùng</label>
              <input id="lLiaisonDoc" class="input" type="text" value="${CiseUI.esc(lg.liaison_doctor)}" ${roAttr} />
            </div>
            <div>
              <label class="form-label" for="lLiaisonPhone">SĐT Bác sĩ tháp tùng</label>
              <input id="lLiaisonPhone" class="input" type="text" value="${CiseUI.esc(lg.liaison_phone)}" ${roAttr} />
            </div>
            <div>
              <label class="form-label" for="lPickupStatus">Tình trạng xe đón sân bay</label>
              <select id="lPickupStatus" class="form-select" ${roAttr}>
                <option value="confirmed" ${lg.airport_pickup_status === 'confirmed' ? 'selected' : ''}>Đã chốt xe &amp; BS đón</option>
                <option value="planned" ${lg.airport_pickup_status === 'planned' ? 'selected' : ''}>Đang lên kế hoạch đón</option>
                <option value="not_scheduled" ${lg.airport_pickup_status === 'not_scheduled' ? 'selected' : ''}>Chưa xếp lịch</option>
              </select>
            </div>
            <div>
              <label class="form-label" for="lDriverName">Tài xế &amp; SĐT xe đón</label>
              <div style="display:flex;gap:6px;">
                <input id="lDriverName" class="input" type="text" placeholder="Tên tài xế / Biển số" value="${CiseUI.esc(lg.driver_name)}" ${roAttr} />
                <input id="lDriverPhone" class="input" type="text" placeholder="SĐT" aria-label="Số điện thoại tài xế" value="${CiseUI.esc(lg.driver_phone)}" ${roAttr} />
              </div>
            </div>
            <div class="form-span-2">
              <label class="form-label" for="lDietary">Chế độ ăn / Dị ứng &amp; Thẻ hội viên hãng bay</label>
              <input id="lDietary" class="input" type="text" value="${CiseUI.esc(lg.dietary_note)}" ${roAttr} />
            </div>
          </div>
        </div>
      `;
    } else if (currentTab === 'sessions') {
      body.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${spSessions.length ? spSessions.map((ss) => `
            <div class="dossier-block" style="margin-bottom:0;">
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <strong>${CiseUI.esc(ss.session_track)} · ${CiseUI.esc(ss.role_type)}</strong>
                <span class="mono-metric muted-note">${CiseUI.esc(ss.room_name)} (${CiseUI.esc(ss.slot_start.replace('T', ' '))})</span>
              </div>
              <div style="font-weight:600;">${CiseUI.esc(CiseUI.displayTalkTitle(ss.talk_title_en, hidePlaceholder))}</div>
              <div class="muted-note" style="margin:4px 0 8px;">${CiseUI.esc(CiseUI.displayTalkTitle(ss.talk_title_vi, hidePlaceholder))}</div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                ${CiseUI.getBadge(CiseUI.ABSTRACT_LABELS, ss.abstract_status)}
                ${CiseUI.getBadge(CiseUI.SLIDE_LABELS, ss.slides_status)}
                ${sp.can_edit && ss.abstract_status !== 'approved' ? `<button type="button" class="btn btn-sm btn-primary" data-approve-abs="${CiseUI.esc(ss.id)}" data-ver="${ss.version}">Đánh dấu Đủ Abstract</button>` : ''}
              </div>
            </div>
          `).join('') : CiseUI.renderEmptyState('Chưa có phiên báo cáo nào cho Giáo sư này.')}
          ${sp.can_edit ? `
            <div class="dossier-block" style="margin-bottom:0;">
              <h4 class="dossier-block-title">Thêm bài báo cáo mới cho ${CiseUI.esc(sp.full_name)}</h4>
              <div class="form-grid">
                <div><label class="form-label" for="newSessTrack">Phân ban chuyên môn</label><input id="newSessTrack" class="input" type="text" value="${CiseUI.esc(sp.specialty)}" /></div>
                <div><label class="form-label" for="newSessRole">Vai trò</label>
                  <select id="newSessRole" class="form-select"><option value="Speaker">Báo cáo viên (Speaker)</option><option value="Keynote">Bài giảng chính (Keynote)</option><option value="Moderator">Chủ tọa (Moderator)</option></select>
                </div>
                <div class="form-span-2"><label class="form-label" for="newSessEn">Tên bài tiếng Anh</label><input id="newSessEn" class="input" type="text" placeholder="English talk title" /></div>
                <div class="form-span-2"><label class="form-label" for="newSessVi">Tên bài tiếng Việt</label><input id="newSessVi" class="input" type="text" placeholder="Tiêu đề tiếng Việt" /></div>
                <div><label class="form-label" for="newSessRoom">Phòng dự kiến</label><input id="newSessRoom" class="input" type="text" value="Ballroom A — JW Marriott" /></div>
                <div><label class="form-label" for="newSessStart">Giờ bắt đầu / kết thúc</label>
                  <div style="display:flex;gap:6px;">
                    <input id="newSessStart" class="input" type="text" value="2027-04-23T15:30" />
                    <input id="newSessEnd" class="input" type="text" aria-label="Giờ kết thúc phiên báo cáo" value="2027-04-23T15:55" />
                  </div>
                </div>
              </div>
              <button id="addSessionBtn" type="button" class="btn btn-sm btn-primary" style="margin-top:12px;">Thêm phiên báo cáo</button>
            </div>
          ` : ''}
        </div>
      `;
      body.querySelectorAll('[data-approve-abs]').forEach((b) => {
        b.addEventListener('click', async () => {
          try {
            await CiseAPI.patchSession(b.getAttribute('data-approve-abs'), {
              abstract_status: 'approved',
              version: Number(b.getAttribute('data-ver')),
            });
            CiseUI.showToast('Đã cập nhật trạng thái Abstract.');
            await onDataChanged();
            renderModalContent();
          } catch (err) {
            CiseUI.showToast(err.message, true);
          }
        });
      });
      const addBtn = document.getElementById('addSessionBtn');
      if (addBtn) {
        addBtn.addEventListener('click', async () => {
          const talkEn = document.getElementById('newSessEn').value.trim();
          if (!talkEn) return CiseUI.showToast('Vui lòng nhập tên bài tiếng Anh.', true);
          try {
            await CiseAPI.createSession({
              speaker_id: sp.id,
              session_track: document.getElementById('newSessTrack').value.trim(),
              role_type: document.getElementById('newSessRole').value,
              talk_title_en: talkEn,
              talk_title_vi: document.getElementById('newSessVi').value.trim(),
              room_name: document.getElementById('newSessRoom').value.trim(),
              slot_start: document.getElementById('newSessStart').value.trim(),
              slot_end: document.getElementById('newSessEnd').value.trim(),
            });
            CiseUI.showToast('Đã thêm bài báo cáo mới.');
            await onDataChanged();
            renderModalContent();
          } catch (err) {
            CiseUI.showToast(err.message, true);
          }
        });
      }
    } else if (currentTab === 'restricted' && isAdmin && rs) {
      body.innerHTML = `
        <div class="alert-box alert-amber">
          Khu vực <strong>Hạn chế chỉ dành cho Admin (BSCKII. An / TS.BSCKII. Hữu)</strong> — Dữ liệu này bị tách khỏi payload của Đầu mối khoa và Ban Giám đốc.
        </div>
        <div class="dossier-block">
          <div class="form-grid">
            <div class="form-span-2"><label class="form-label" for="rPassportDrive">Đường dẫn tệp Hộ chiếu gốc trên Google Drive</label><input id="rPassportDrive" class="input" type="text" value="${CiseUI.esc(rs.passport_drive_url)}" /></div>
            <div><label class="form-label" for="rPassportLast4">4 ký tự cuối số hộ chiếu (tối đa 4 ký tự)</label><input id="rPassportLast4" class="input" type="text" maxlength="4" value="${CiseUI.esc(rs.passport_last4)}" /></div>
            <div><label class="form-label" for="rPassportExp">Ngày hết hạn hộ chiếu (YYYY-MM-DD)</label><input id="rPassportExp" class="input" type="text" value="${CiseUI.esc(rs.passport_expiry)}" /></div>
            <div><label class="form-label" for="rTicketPnr">Mã đặt chỗ vé bay (PNR) / Hướng dẫn xuất vé</label><input id="rTicketPnr" class="input" type="text" value="${CiseUI.esc(rs.ticket_pnr)}" /></div>
            <div><label class="form-label" for="rTicketQuote">Báo giá vé máy bay (VNĐ)</label><input id="rTicketQuote" class="input" type="number" value="${CiseUI.esc(rs.ticket_quote_vnd || 0)}" /></div>
            <div><label class="form-label" for="rHotelConf">Mã xác nhận Khách sạn</label><input id="rHotelConf" class="input" type="text" value="${CiseUI.esc(rs.hotel_conf_code)}" /></div>
            <div><label class="form-label" for="rHotelCost">Chi phí Khách sạn (VNĐ)</label><input id="rHotelCost" class="input" type="number" value="${CiseUI.esc(rs.hotel_cost_vnd || 0)}" /></div>
            <div class="form-span-2"><label class="form-label" for="rAdminNotes">Ghi chú tài chính / Đối ngoại nội bộ Admin</label><textarea id="rAdminNotes" class="textarea">${CiseUI.esc(rs.admin_notes)}</textarea></div>
          </div>
        </div>
      `;
    } else if (currentTab === 'comms') {
      body.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${sp.can_edit ? `
          <div class="dossier-block" style="margin-bottom:0;">
            <div class="form-grid">
              <div><label class="form-label" for="cChannel">Kênh trao đổi</label>
                <select id="cChannel" class="form-select"><option value="Zalo">Zalo</option><option value="Email">Email</option><option value="Điện thoại">Điện thoại</option><option value="Họp nội bộ">Họp nội bộ</option></select>
              </div>
              <div><label class="form-label" for="cSummary">Ghi chú trao đổi mới</label><input id="cSummary" class="input" type="text" placeholder="Ví dụ: Đã nhắc đầu mối gửi bổ sung CV..." /></div>
            </div>
            <button id="addCommBtn" type="button" class="btn btn-sm btn-primary" style="margin-top:10px;">Ghi nhật ký</button>
          </div>` : ''}
          <div class="table-scroll-wrap">
            <table class="data-table">
              <thead><tr><th>Thời gian</th><th>Kênh</th><th>Người ghi</th><th>Nội dung</th></tr></thead>
              <tbody>
                ${spComms.length ? spComms.map((c) => `<tr><td class="mono-metric">${CiseUI.esc(c.logged_at.slice(0, 16).replace('T', ' '))}</td><td>${CiseUI.esc(c.channel)}</td><td>${CiseUI.esc(c.author_name)}</td><td>${CiseUI.esc(c.summary)}</td></tr>`).join('') : '<tr><td colspan="4" class="muted-note">Chưa có nhật ký trao đổi cho diễn giả này.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      `;
      const addCommBtn = document.getElementById('addCommBtn');
      if (addCommBtn) {
        addCommBtn.addEventListener('click', async () => {
          const sum = document.getElementById('cSummary').value.trim();
          if (!sum) return CiseUI.showToast('Vui lòng nhập nội dung trao đổi.', true);
          try {
            await CiseAPI.createComm({
              speaker_id: sp.id,
              channel: document.getElementById('cChannel').value,
              summary: sum,
            });
            CiseUI.showToast('Đã ghi nhật ký trao đổi.');
            await onDataChanged();
            renderModalContent();
          } catch (err) {
            CiseUI.showToast(err.message, true);
          }
        });
      }
    }
  }

  async function saveCurrentTab() {
    const sp = currentState.speakers.find((s) => s.id === currentSpkId);
    if (!sp) return;
    try {
      if (currentTab === 'profile') {
        await CiseAPI.patchSpeaker(sp.id, {
          salutation_vi: document.getElementById('fSalutationVi').value,
          salutation_en: document.getElementById('fSalutationEn').value,
          coordinator_name: document.getElementById('fCoordName').value.trim(),
          coordinator_phone: document.getElementById('fCoordPhone').value.trim(),
          invitation_status: document.getElementById('fInvStatus').value,
          cv_status: document.getElementById('fCvStatus').value,
          passport_on_drive: document.getElementById('fPassportDrive').checked,
          portrait_ready: document.getElementById('fPortraitReady').checked,
          dossier_summary: document.getElementById('fDossierSummary').value.trim(),
          version: sp.version,
        });
      } else if (currentTab === 'logistics') {
        const lg = currentState.logistics[sp.id] || {};
        await CiseAPI.patchLogistics(sp.id, {
          visa_status: document.getElementById('lVisaStatus').value,
          onsite_stage: document.getElementById('lOnsiteStage').value,
          flight_outbound: document.getElementById('lFlightOut').value.trim(),
          flight_inbound: document.getElementById('lFlightIn').value.trim(),
          hotel_name: document.getElementById('lHotelName').value.trim(),
          hotel_nights: Number(document.getElementById('lHotelNights').value || 0),
          liaison_doctor: document.getElementById('lLiaisonDoc').value.trim(),
          liaison_phone: document.getElementById('lLiaisonPhone').value.trim(),
          airport_pickup_status: document.getElementById('lPickupStatus').value,
          driver_name: document.getElementById('lDriverName').value.trim(),
          driver_phone: document.getElementById('lDriverPhone').value.trim(),
          dietary_note: document.getElementById('lDietary').value.trim(),
          version: lg.version,
        });
      } else if (currentTab === 'restricted') {
        const rs = (currentState.restrictedAdmin || {})[sp.id] || {};
        await CiseAPI.patchRestricted(sp.id, {
          passport_drive_url: document.getElementById('rPassportDrive').value.trim(),
          passport_last4: document.getElementById('rPassportLast4').value.trim(),
          passport_expiry: document.getElementById('rPassportExp').value.trim(),
          ticket_pnr: document.getElementById('rTicketPnr').value.trim(),
          ticket_quote_vnd: Number(document.getElementById('rTicketQuote').value || 0),
          hotel_conf_code: document.getElementById('rHotelConf').value.trim(),
          hotel_cost_vnd: Number(document.getElementById('rHotelCost').value || 0),
          admin_notes: document.getElementById('rAdminNotes').value.trim(),
          version: rs.version,
        });
      }
      CiseUI.showToast('Đã lưu cập nhật thành công.');
      await onDataChanged();
      renderModalContent();
    } catch (err) {
      CiseUI.showToast(err.message, true);
    }
  }

  function initModal(refreshCallback) {
    onDataChanged = refreshCallback;
    document.getElementById('closeModalBtn').addEventListener('click', closeModal);
    document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
    document.getElementById('saveModalBtn').addEventListener('click', saveCurrentTab);

    const backdrop = document.getElementById('speakerModalBackdrop');
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
      });
    }

    const zaloBtn = document.getElementById('modalCopyZaloBtn');
    if (zaloBtn) {
      zaloBtn.addEventListener('click', async () => {
        if (!currentState || !currentSpkId) return;
        const sp = currentState.speakers.find((s) => s.id === currentSpkId);
        if (!sp) return;
        const msg = CiseZalo.buildSingleSpeakerZalo(sp, currentState.logistics, currentState.sessions);
        const ok = await CiseUI.copyText(msg);
        CiseUI.showToast(ok ? `Đã sao chép tin Zalo của ${sp.full_name}` : 'Không thể truy cập clipboard.', !ok);
      });
    }

    document.querySelectorAll('#modalTabs [data-mtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentTab = btn.getAttribute('data-mtab');
        renderModalContent();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (!currentSpkId) return;
      if (e.key === 'Escape') {
        closeModal();
        return;
      }
      if (e.key !== 'Tab') return;
      const panel = document.querySelector('#speakerModalBackdrop .drawer-panel');
      if (!panel) return;
      const focusable = Array.from(
        panel.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
      ).filter((el) => el.offsetParent !== null && !el.closest('.hidden'));
      if (!focusable.length) {
        e.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const idx = focusable.indexOf(document.activeElement);
      e.preventDefault();
      if (e.shiftKey) {
        if (idx <= 0) last.focus();
        else focusable[idx - 1].focus();
      } else if (idx === -1 || idx >= focusable.length - 1) {
        first.focus();
      } else {
        focusable[idx + 1].focus();
      }
    });
  }

  function openModal(state, spkId, tab = 'profile') {
    const ae = document.activeElement;
    lastTrigger = (ae instanceof HTMLElement && ae.id !== 'viewContainer' && ae !== document.body && ae !== document.documentElement) ? ae : null;
    lastSpkId = spkId;
    currentState = state;
    currentSpkId = spkId;
    currentTab = tab || 'profile';
    document.getElementById('speakerModalBackdrop').classList.remove('hidden');
    renderModalContent();
    const closeBtn = document.getElementById('closeModalBtn');
    if (closeBtn && typeof closeBtn.focus === 'function') {
      closeBtn.focus();
    }
  }

  function syncState(state) {
    currentState = state;
  }

  global.CiseModal = { initModal, openModal, closeModal, syncState };
})(window);
