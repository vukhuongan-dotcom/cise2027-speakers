/* UI Helpers, Enum Labels (100% tiếng Việt, Zero-Teal), Portrait Focus & Empty States */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function removeAccents(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  }

  function showToast(msg, isError = false) {
    const box = document.getElementById('toastContainer');
    if (!box) return;
    const el = document.createElement('div');
    el.className = `toast ${isError ? 'toast-error' : ''}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3600);
  }

  const ROLE_LABELS = {
    admin: 'Điều phối Khối (Admin)',
    coordinator: 'Đầu mối Khoa',
    viewer: 'Ban Giám đốc (Chỉ xem)',
  };

  const INVITE_LABELS = {
    issued: ['Đã gửi thư mời chính thức', 'badge-green'],
    needs_reissue: ['Cần xuất lại PDF', 'badge-amber'],
    pending_issue: ['Chưa xuất thư mời', 'badge-red'],
    pending_reply: ['Chờ duyệt gửi thư', 'badge-amber'],
  };

  const CV_LABELS = {
    completed: ['Đủ CV gốc & Tóm tắt', 'badge-green'],
    bio_only: ['Mới có Bio (thiếu CV)', 'badge-amber'],
    missing: ['Chưa có CV', 'badge-red'],
  };

  const VISA_LABELS = {
    approved: ['Đã có E-visa', 'badge-green'],
    exempt_or_verify: ['Miễn/Kiểm tra visa', 'badge-navy'],
    pending_apply: ['Chưa xin E-visa', 'badge-amber'],
    not_applicable: ['Chưa áp dụng', 'badge-slate'],
  };

  const PICKUP_LABELS = {
    confirmed: ['Đã chốt xe & BS đón', 'badge-green'],
    planned: ['Đang lên kế hoạch đón', 'badge-amber'],
    not_scheduled: ['Chưa xếp lịch đón', 'badge-slate'],
  };

  const ONSITE_LABELS = {
    pending_confirmation: ['Chờ xác nhận tham dự', 'badge-slate'],
    pre_arrival: ['Chuẩn bị trước hội nghị', 'badge-slate'],
    arriving_tsn: ['Sắp đáp / Đón Tân Sơn Nhất', 'badge-amber'],
    at_hotel: ['Đang lưu trú The Reverie Saigon', 'badge-navy'],
    upcoming_talk: ['Sắp lên bục trong 2 giờ', 'badge-red'],
    completed_departing: ['Đã báo cáo / Chuẩn bị ra sân bay', 'badge-green'],
  };

  const MILESTONE_STATUS_LABELS = {
    completed: ['Hoàn tất', 'badge-green'],
    in_progress: ['Đang thực hiện', 'badge-navy'],
    action_required: ['Cần xử lý gấp', 'badge-red'],
    pending: ['Chưa bắt đầu', 'badge-slate'],
  };

  const ABSTRACT_LABELS = {
    approved: ['Đã duyệt Abstract', 'badge-green'],
    submitted: ['Đã nộp Abstract', 'badge-navy'],
    pending: ['Chờ nộp Abstract', 'badge-amber'],
  };

  const SLIDE_LABELS = {
    ready: ['Đã nhận Slide PPTX', 'badge-green'],
    pending: ['Chưa nộp Slide', 'badge-amber'],
  };

  const PORTRAIT_FOCUS = {
    SPK06: '58% 15%',
    SPK07: '50% 15%',
    SPK08: '49% 12%',
    SPK09: '13% 12%',
    SPK10: '49% 15%',
    SPK20: '54% 12%',
  };

  function getBadge(map, key, fallback = '—') {
    const found = map[key];
    if (!found) return `<span class="badge badge-slate">${esc(fallback)}</span>`;
    return `<span class="badge ${found[1]}">${esc(found[0])}</span>`;
  }

  function formatVnd(num) {
    const val = Number(num || 0);
    if (!val) return 'Chưa cập nhật';
    return `${val.toLocaleString('vi-VN')} VNĐ`;
  }

  function computeUrgencyTier(milestone) {
    if (milestone.status === 'completed') {
      return { tier: 'green', label: 'Hoàn tất (Xanh)', badge: 'badge-green' };
    }
    if (milestone.status === 'action_required') {
      return { tier: 'red', label: 'Cần xử lý gấp (Đỏ)', badge: 'badge-red' };
    }
    const today = new Date();
    const due = new Date(`${milestone.due_date}T23:59:59`);
    const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 3600 * 24));
    if (diffDays <= 7) {
      return { tier: 'red', label: `Còn ${Math.max(diffDays, 0)} ngày / Quá hạn (Đỏ)`, badge: 'badge-red' };
    }
    if (diffDays <= 21) {
      return { tier: 'amber', label: `Còn ${diffDays} ngày (Vàng)`, badge: 'badge-amber' };
    }
    return { tier: 'slate', label: `Hạn ${milestone.due_date}`, badge: 'badge-slate' };
  }

  function speakerInitials(fullName) {
    const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'GS';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  function fullSpeakerTitle(sp) {
    return `${sp.salutation_vi} ${sp.full_name}`.trim();
  }

  function renderPortraitHtml(sp, small = false) {
    const cls = small ? 'drawer-portrait-sm' : 'portrait-23';
    if (sp && sp.portrait_url) {
      const focus = PORTRAIT_FOCUS[sp.id] || '50% 15%';
      return `<div class="${cls}"><img src="${esc(sp.portrait_url)}" alt="${esc(sp.full_name)}" style="object-position:${esc(focus)};" /></div>`;
    }
    return `
      <div class="${cls}" aria-label="Chưa có ảnh chân dung">
        <div class="monogram-23">
          <div class="monogram-code">${esc((sp && sp.id) || 'GS')}</div>
          <div class="monogram-letters" style="${small ? 'font-size:19px;' : ''}">${esc(speakerInitials(sp && sp.full_name))}</div>
          ${small ? '' : `<div class="monogram-region">${esc((sp && sp.region_group) || '')}</div>`}
        </div>
      </div>`;
  }

  function renderScopeSwitcherHtml(state) {
    const mode = state && state.scopeMode === 'all' ? 'all' : 'tq1';
    const tq1Count = state && typeof state.tq1Count === 'number' ? state.tq1Count : 7;
    const allCount = state && typeof state.allConfirmedCount === 'number' ? state.allConfirmedCount : 18;
    return `
      <div class="view-switcher scope-switcher" role="group" aria-label="Chọn phạm vi hiển thị diễn giả">
        <button id="scopeModeTq1" type="button" class="switch-btn ${mode === 'tq1' ? 'active' : ''}" data-scope-mode="tq1">Đoàn TS. Hữu (${tq1Count})</button>
        <button id="scopeModeAll" type="button" class="switch-btn ${mode === 'all' ? 'active' : ''}" data-scope-mode="all">Toàn Khối (${allCount})</button>
      </div>`;
  }

  function renderEmptyState(msg, actionId, actionLabel) {
    return `
      <div class="empty-box">
        <p style="margin:0 0 ${actionId ? '12px' : '0'};">${esc(msg)}</p>
        ${actionId && actionLabel ? `<button type="button" id="${esc(actionId)}" class="btn btn-sm">${esc(actionLabel)}</button>` : ''}
      </div>`;
  }

  function renderErrorState(msg, retryId) {
    return `
      <div class="alert-box alert-red">
        <strong>Không thể tải dữ liệu:</strong> ${esc(msg)}
        ${retryId ? `<div style="margin-top:8px;"><button type="button" id="${esc(retryId)}" class="btn btn-sm">Thử lại</button></div>` : ''}
      </div>`;
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    ta.remove();
    return ok;
  }

  function deptName(label) {
    return String(label || '').replace(/\s*\([A-Z0-9]+\)\s*$/, '').trim();
  }

  function displayTalkTitle(title, hidePlaceholder = false) {
    const raw = String(title || '');
    if (!hidePlaceholder) return raw;
    return raw.replace(/\[CẦN HỎI[^\]]*\]/gi, '(đang cập nhật)');
  }

  function computeSpeakerReadiness(sp, lg) {
    const logistics = lg || {};
    const inv = sp.invitation_status;
    const cv = sp.cv_status;
    const passport = Boolean(sp.passport_on_drive);
    const visa = logistics.visa_status || 'pending_apply';

    const invState = inv === 'issued' ? 'done' : (inv === 'needs_reissue' || inv === 'pending_reply' ? 'warn' : 'miss');
    const cvState = cv === 'completed' ? 'done' : (cv === 'bio_only' ? 'warn' : 'miss');
    const passState = passport ? 'done' : 'miss';
    const visaState = (visa === 'approved' || visa === 'exempt_or_verify') ? 'done' : (visa === 'pending_apply' ? 'warn' : 'miss');

    const descFor = (map, key, fallback) => (map[key] ? map[key][0] : fallback);
    const steps = [
      { label: 'Thư mời', state: invState, desc: descFor(INVITE_LABELS, inv, 'Chưa xuất thư mời') },
      { label: 'CV', state: cvState, desc: descFor(CV_LABELS, cv, 'Chưa có CV') },
      { label: 'Hộ chiếu', state: passState, desc: passport ? 'Đã có tại Drive' : 'Chờ nộp Drive' },
      { label: 'Visa', state: visaState, desc: descFor(VISA_LABELS, visa, 'Chưa áp dụng') },
    ];

    let nextBadge = ['Hồ sơ sẵn sàng', 'badge-green'];
    if (inv !== 'issued') {
      if (inv === 'needs_reissue') nextBadge = ['Cần xuất lại thư mời', 'badge-amber'];
      else if (inv === 'pending_reply') nextBadge = ['Chờ duyệt gửi thư', 'badge-amber'];
      else nextBadge = ['Cần xuất thư mời', 'badge-red'];
    } else if (cv !== 'completed') {
      nextBadge = cv === 'bio_only' ? ['Cần bổ sung CV gốc', 'badge-amber'] : ['Cần thu thập CV', 'badge-red'];
    } else if (!passport) {
      nextBadge = ['Chờ hộ chiếu Drive', 'badge-amber'];
    } else if (visa === 'pending_apply') {
      nextBadge = ['Cần xin E-visa', 'badge-amber'];
    }

    return { nextBadge, steps };
  }

  global.CiseUI = {
    esc,
    removeAccents,
    showToast,
    ROLE_LABELS,
    INVITE_LABELS,
    CV_LABELS,
    VISA_LABELS,
    PICKUP_LABELS,
    ONSITE_LABELS,
    MILESTONE_STATUS_LABELS,
    ABSTRACT_LABELS,
    SLIDE_LABELS,
    PORTRAIT_FOCUS,
    getBadge,
    formatVnd,
    computeUrgencyTier,
    computeSpeakerReadiness,
    deptName,
    displayTalkTitle,
    speakerInitials,
    fullSpeakerTitle,
    renderPortraitHtml,
    renderScopeSwitcherHtml,
    renderEmptyState,
    renderErrorState,
    copyText,
  };
})(window);
