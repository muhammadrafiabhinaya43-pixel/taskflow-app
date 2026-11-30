function getAdvice(showTimestamp = false) {
  const aiEl = $("aiMessage");
  if (!aiEl) return;

  const pending = tasks.filter(t => !t.completed);
  const completed = tasks.filter(t => t.completed);

  if (tasks.length === 0) {
    aiEl.innerHTML = `<div class="ai-alert-card safe">Halo! Daftar tugasmu masih kosong. Klik <strong>+ Tambah Tugas</strong> lalu isi judul dan <strong>deadline</strong> agar AI dapat menyusun strategi pengerjaan.</div>`;
    return;
  }
  if (pending.length === 0) {
    aiEl.innerHTML = `<div class="ai-alert-card safe">🎉 <strong>Target Tercapai!</strong> Seluruh <strong>${completed.length} tugas</strong> sudah selesai 100%.</div>`;
    return;
  }

  const analyzed = pending.map(t => ({ task: t, info: analyzeDeadline(t.deadline, false) }))
    .sort((a, b) => a.info.daysLeft - b.info.daysLeft);

  const overdue = analyzed.filter(x => x.info.isOverdue);
  const dueToday = analyzed.filter(x => x.info.daysLeft === 0);
  const dueSoon = analyzed.filter(x => x.info.daysLeft > 0 && x.info.daysLeft <= 3);

  let alertHtml = "";
  if (overdue.length > 0) {
    alertHtml = `<div class="ai-alert-card danger">🚨 <strong>Prioritas Darurat:</strong> Ada <strong>${overdue.length} tugas terlambat</strong>. Segera kejar <em>"${escapeHTML(overdue[0].task.name)}"</em> terlebih dahulu!</div>`;
  } else if (dueToday.length > 0) {
    alertHtml = `<div class="ai-alert-card">🔥 <strong>Fokus Hari Ini:</strong> Selesaikan <em>"${escapeHTML(dueToday[0].task.name)}"</em> karena jatuh tempo <strong>hari ini</strong>.</div>`;
  } else if (dueSoon.length > 0) {
    alertHtml = `<div class="ai-alert-card">⏳ <strong>Rekomendasi Jadwal:</strong> Kerjakan <em>"${escapeHTML(dueSoon[0].task.name)}"</em> (${dueSoon[0].info.label}) sebelum menumpuk.</div>`;
  } else if (analyzed[0].info.hasDeadline) {
    alertHtml = `<div class="ai-alert-card safe">📅 <strong>Jadwal Terkendali:</strong> Tugas terdekatmu adalah <em>"${escapeHTML(analyzed[0].task.name)}"</em> (${analyzed[0].info.label}).</div>`;
  } else {
    alertHtml = `<div class="ai-alert-card safe">📌 Kamu punya <strong>${pending.length} tugas aktif</strong>. Mulailah dari <em>"${escapeHTML(pending[0].name)}"</em>.</div>`;
  }

  const topList = analyzed.slice(0, 3).map((item, idx) =>
    `<div class="ai-step-item">
      <span><strong>#${idx + 1}</strong> ${escapeHTML(item.task.name)}</span>
      <span style="opacity:0.85; font-size:0.73rem; white-space:nowrap;">${item.info.label.split('(')[0].trim()}</span>
    </div>`
  ).join("");

  const now = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const timeTag = showTimestamp ? `<span class="ai-timestamp">✓ Dianalisis AI pada ${now}</span>` : "";

  aiEl.innerHTML = `${alertHtml}
    <div style="font-size:0.78rem; font-weight:700; color:#c7d2fe; margin-bottom:4px;">🎯 Urutan Pengerjaan Disarankan:</div>
    <div class="ai-step-list">${topList}</div>
    ${timeTag}`;
}
