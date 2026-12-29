/* Sinh mẫu tin nhắc Zalo 1 chạm theo từng khoa đầu mối */
(function (global) {
  'use strict';

  function buildDeptZaloReminder(deptScope, deptLabel, coordinatorName, speakers, milestones, sessions) {
    const deptSpeakers = speakers.filter((s) => s.hospital_dept_scope === deptScope && s.confirmation_status === 'confirmed');
    const lines = [
      `Kính gửi ${coordinatorName || 'Quý Anh/Chị đầu mối'} (${deptLabel}),`,
      `Ban Điều phối Khối Ngoại Tổng Quát kính cập nhật tình trạng hồ sơ ${deptSpeakers.length} Giáo sư Quốc tế chuẩn bị cho Hội nghị CISE 2027 (23–24/04/2027):`,
      '',
    ];

    deptSpeakers.forEach((sp, idx) => {
      const missing = [];
      if (sp.invitation_status === 'pending_issue') missing.push('Chưa xuất thư mời BVBD');
      if (sp.invitation_status === 'needs_reissue') missing.push('Xuất lại thư mời PDF từ XLSX cập nhật');
      if (sp.cv_status !== 'completed') missing.push(sp.cv_status === 'bio_only' ? 'Bổ sung CV gốc đầy đủ' : 'Chưa có CV gốc');
      if (!sp.portrait_ready) missing.push('Ảnh chân dung tỷ lệ 2:3');
      if (!sp.passport_on_drive) missing.push('Bản scan Hộ chiếu (lưu vào thư mục Google Drive)');

      const spSessions = sessions.filter((ss) => ss.speaker_id === sp.id);
      spSessions.forEach((ss) => {
        if (ss.abstract_status !== 'approved') {
          const isTruncated = (ss.talk_title_en || '').includes('CẦN HỎI') || (ss.talk_title_en || '').includes('(TBD)');
          missing.push(isTruncated ? 'Chốt tên bài & nộp Abstract (hạn 31/01/2027)' : 'Hoàn tất duyệt Abstract (hạn 31/01/2027)');
        }
      });

      const spUrgentMs = milestones.filter(
        (m) => m.speaker_id === sp.id && (m.status === 'action_required' || m.blocker_note)
      );
      if (spUrgentMs.length && spUrgentMs[0].blocker_note && !missing.includes(spUrgentMs[0].blocker_note)) {
        missing.push(spUrgentMs[0].blocker_note);
      }

      const summary = missing.length ? missing.join('; ') : 'Đã cơ bản đầy đủ hồ sơ hiện tại';
      lines.push(`${idx + 1}. ${sp.salutation_vi} ${sp.full_name} (${sp.id} · Drive ${sp.drive_folder_name}):`);
      lines.push(`   -> Cần bổ sung: ${summary}.`);
    });

    lines.push('');
    lines.push('Nhờ Quý Anh/Chị hỗ trợ đôn đốc và gửi bổ sung bản scan Hộ chiếu/CV vào thư mục Google Drive tương ứng giúp Khối. Trân trọng cảm ơn!');
    return lines.join('\n');
  }

  function buildSingleSpeakerZalo(sp, logistics, sessions) {
    const lg = logistics[sp.id] || {};
    const spSess = sessions.filter((s) => s.speaker_id === sp.id);
    const talks = spSess.map((s) => `- ${s.talk_title_en || s.talk_title_vi} (${s.room_name || 'Chưa chốt phòng'})`).join('\n');
    return [
      `[CISE 2027 — CẬP NHẬT DIỄN GIẢ ${sp.id}]`,
      `Giáo sư: ${sp.salutation_vi} ${sp.full_name} (${sp.country_city})`,
      `Đầu mối khoa: ${sp.coordinator_name || '—'} (${sp.coordinator_phone || '—'})`,
      `Thư mục Drive: ${sp.drive_folder_name}`,
      `Chuyến bay đến: ${lg.flight_outbound || 'Chưa cập nhật'}`,
      `Khách sạn: ${lg.hotel_name || 'The Reverie Saigon'} (${lg.hotel_nights || 0} đêm)`,
      `BS tháp tùng: ${lg.liaison_doctor || 'Chưa phân công'} (${lg.liaison_phone || '—'})`,
      talks ? `Phiên báo cáo:\n${talks}` : 'Phiên báo cáo: Chưa xếp lịch',
    ].join('\n');
  }

  global.CiseZalo = {
    buildDeptZaloReminder,
    buildSingleSpeakerZalo,
  };
})(window);
