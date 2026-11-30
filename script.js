const API_URL = 'https://taskflow-app-gx1r.vercel.app/api/tasks';
const STORAGE_KEY = 'taskflow_v2_tasks';

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let editId = null;
const $ = id => document.getElementById(id);

if ($("today")) {
  $("today").textContent = new Date().toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });
}

function syncLocal() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); } catch (e) {}
}

function analyzeDeadline(deadlineStr, completed = false) {
  if (!deadlineStr) {
    return { hasDeadline: false, label: "Tanpa deadline", badgeClass: "neutral", daysLeft: Infinity, isUrgent: false, isOverdue: false };
  }
  const cleanDate = String(deadlineStr).split("T")[0];
  const parts = cleanDate.split("-");
  if (parts.length !== 3) {
    return { hasDeadline: true, label: cleanDate, badgeClass: "neutral", daysLeft: Infinity, isUrgent: false, isOverdue: false };
  }
  const targetDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const daysLeft = Math.round((targetDate.getTime() - today.getTime()) / 86400000);
  const fmt = targetDate.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

  if (completed) return { hasDeadline: true, label: `📅 ${fmt} (Selesai)`, badgeClass: "done-badge", daysLeft, isUrgent: false, isOverdue: false };
  if (daysLeft < 0) return { hasDeadline: true, label: `⚠️ Terlambat ${Math.abs(daysLeft)} hari (${fmt})`, badgeClass: "high", daysLeft, isUrgent: true, isOverdue: true };
  if (daysLeft === 0) return { hasDeadline: true, label: `🔥 Hari Ini! (${fmt})`, badgeClass: "high", daysLeft: 0, isUrgent: true, isOverdue: false };
  if (daysLeft === 1) return { hasDeadline: true, label: `⏰ Besok (${fmt})`, badgeClass: "medium", daysLeft: 1, isUrgent: true, isOverdue: false };
  if (daysLeft <= 3) return { hasDeadline: true, label: `⏳ ${daysLeft} hari lagi (${fmt})`, badgeClass: "medium", daysLeft, isUrgent: true, isOverdue: false };
  return { hasDeadline: true, label: `📅 ${fmt} (${daysLeft} hari lagi)`, badgeClass: "low", daysLeft, isUrgent: false, isOverdue: false };
}

async function loadTasks() {
  renderTasks();
  getAdvice();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(API_URL, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        tasks = data.map(item => ({
          id: String(item.id || item.taskId || Date.now()),
          name: item.name || "Tanpa Judul",
          desc: item.desc || "",
          category: item.category || "Kuliah",
          deadline: item.deadline || "",
          completed: Boolean(item.completed)
        }));
        syncLocal();
        renderTasks();
        getAdvice();
      }
    }
  } catch (e) {}
}

function setFilter(value, btn) {
  if ($("filter")) $("filter").value = value;
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  renderTasks();
}

function openForm() {
  if ($("taskForm")) $("taskForm").classList.remove("hidden");
  if ($("formTitle")) $("formTitle").textContent = editId !== null ? "Edit Tugas" : "Tambah Tugas Baru";
  if ($("taskName")) $("taskName").focus();
}

function closeForm() {
  if ($("taskForm")) $("taskForm").classList.add("hidden");
  if ($("taskName")) $("taskName").value = "";
  if ($("taskDesc")) $("taskDesc").value = "";
  if ($("deadline")) $("deadline").value = "";
  editId = null;
}

function saveTask() {
  const name = $("taskName") ? $("taskName").value.trim() : "";
  if (!name) { if ($("taskName")) $("taskName").focus(); return; }

  const data = {
    name,
    desc: $("taskDesc") ? $("taskDesc").value.trim() : "",
    category: $("category") ? $("category").value : "Kuliah",
    deadline: $("deadline") ? $("deadline").value : "",
    completed: false
  };

  if (editId !== null) {
    const existing = tasks.find(t => String(t.id) === String(editId));
    if (existing) {
      const updated = { ...existing, ...data, id: String(editId), completed: existing.completed };
      Object.assign(existing, updated);
      syncLocal(); closeForm(); renderTasks(); getAdvice();
      fetch(`${API_URL}?id=${encodeURIComponent(updated.id)}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updated)
      }).catch(() => {});
    }
  } else {
    const newTask = { id: Date.now().toString(), ...data };
    tasks.unshift(newTask);
    syncLocal(); closeForm(); renderTasks(); getAdvice();
    fetch(API_URL, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(newTask)
    }).catch(() => {});
  }
}

function toggleTask(id) {
  const task = tasks.find(t => String(t.id) === String(id));
  if (!task) return;
  task.completed = !task.completed;
  syncLocal(); renderTasks(); getAdvice();
  fetch(`${API_URL}?id=${encodeURIComponent(id)}`, {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(task)
  }).catch(() => {});
}

function deleteTask(id) {
  tasks = tasks.filter(t => String(t.id) !== String(id));
  syncLocal(); renderTasks(); getAdvice();
  fetch(`${API_URL}?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
}

function editTask(id) {
  const task = tasks.find(t => String(t.id) === String(id));
  if (!task) return;
  editId = String(id);
  if ($("taskName")) $("taskName").value = task.name;
  if ($("taskDesc")) $("taskDesc").value = task.desc || "";
  if ($("category")) $("category").value = task.category || "Kuliah";
  if ($("deadline")) $("deadline").value = task.deadline || "";
  openForm();
}

function escapeHTML(val) {
  return String(val).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
}

function renderTasks() {
  const list = $("taskList");
  if (!list) return;
  const filter = $("filter") ? $("filter").value : "all";
  const search = $("search") ? $("search").value.toLowerCase() : "";

  const sorted = [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return analyzeDeadline(a.deadline, a.completed).daysLeft - analyzeDeadline(b.deadline, b.completed).daysLeft;
  });

  const filtered = sorted.filter(task => {
    const info = analyzeDeadline(task.deadline, task.completed);
    const matchSearch = (task.name || "").toLowerCase().includes(search) || (task.desc || "").toLowerCase().includes(search);
    const matchFilter =
      filter === "all" ||
      (filter === "pending" && !task.completed) ||
      (filter === "completed" && task.completed) ||
      (filter === "urgent" && !task.completed && info.isUrgent);
    return matchSearch && matchFilter;
  });

  list.innerHTML = "";
  if (filtered.length === 0) {
    list.innerHTML = '<div class="empty"><h3>📋 Belum ada tugas</h3><p>Klik "+ Tambah Tugas" untuk mencatat aktivitas dan tenggat waktumu.</p></div>';
  } else {
    filtered.forEach(task => {
      const info = analyzeDeadline(task.deadline, task.completed);
      list.innerHTML += `
        <div class="task-item ${task.completed ? "done" : ""}">
          <div class="task-info">
            <input type="checkbox" ${task.completed ? "checked" : ""} onchange="toggleTask('${task.id}')">
            <div>
              <h3>${escapeHTML(task.name)}</h3>
              <p>${escapeHTML(task.desc || "Tidak ada deskripsi tambahan")}</p>
              <div class="tags">
                <span class="tag">📂 ${escapeHTML(task.category || "Umum")}</span>
                <span class="tag ${info.badgeClass}">${info.label}</span>
              </div>
            </div>
          </div>
          <div class="task-actions">
            <button type="button" onclick="editTask('${task.id}')" title="Edit">✏️</button>
            <button type="button" class="delete" onclick="deleteTask('${task.id}')" title="Hapus">🗑</button>
          </div>
        </div>`;
    });
  }
  updateStats();
}

function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending = total - completed;
  const progress = total ? Math.round((completed / total) * 100) : 0;

  if ($("total")) $("total").textContent = total;
  if ($("pending")) $("pending").textContent = pending;
  if ($("completed")) $("completed").textContent = completed;
  if ($("progress")) $("progress").textContent = progress + "%";
  if ($("circleText")) $("circleText").textContent = progress + "%";
  if ($("circle")) $("circle").style.background = `conic-gradient(#6366f1 ${progress}%, #e2e8f0 ${progress}%)`;

  const activeDeadlines = tasks
    .filter(t => !t.completed && t.deadline)
    .map(t => ({ task: t, info: analyzeDeadline(t.deadline, false) }))
    .sort((a, b) => a.info.daysLeft - b.info.daysLeft);

  if ($("deadlineSummary")) {
    $("deadlineSummary").innerHTML = activeDeadlines.length === 0
      ? "Semua jadwal aman atau belum ada deadline aktif."
      : `Terdekat: <strong>${escapeHTML(activeDeadlines[0].task.name)}</strong> — ${activeDeadlines[0].info.label}.`;
  }
}

function runAiAnalysis() {
  const aiEl = $("aiMessage");
  if (!aiEl) return;
  aiEl.innerHTML = `<div class="ai-alert-card">⏳ <em>AI sedang mengevaluasi deadline, kategori, dan estimasi waktu pengerjaan...</em></div>`;
  setTimeout(() => getAdvice(true), 350);
}

function getAdvice(showTimestamp = false) {
  const aiEl = $("aiMessage");
  if (!aiEl) return;

  const pending = tasks.filter(t => !t.completed);
  const completed = tasks.filter(t => t.completed);

  if (tasks.length === 0) {
    aiEl.innerHTML = `<div class="ai-alert-card safe">✨ <strong>Siap Membantu!</strong> Tambahkan tugas beserta <strong>deadline</strong>-nya agar AI dapat menyusun strategi fokus dan estimasi waktu pengerjaan.</div>`;
    return;
  }
  if (pending.length === 0) {
    aiEl.innerHTML = `<div class="ai-alert-card safe">🎉 <strong>Performa 100%!</strong> Seluruh <strong>${completed.length} tugas</strong> telah tuntas tepat waktu.</div>`;
    return;
  }

  const analyzed = pending.map(t => ({ task: t, info: analyzeDeadline(t.deadline, false) }))
    .sort((a, b) => a.info.daysLeft - b.info.daysLeft);

  const overdue = analyzed.filter(x => x.info.isOverdue);
  const dueToday = analyzed.filter(x => x.info.daysLeft === 0);
  const dueSoon = analyzed.filter(x => x.info.daysLeft > 0 && x.info.daysLeft <= 3);

  // Analisis kategori terbanyak & estimasi sesi fokus
  const catCount = {};
  pending.forEach(t => { const c = t.category || "Umum"; catCount[c] = (catCount[c] || 0) + 1; });
  const topCat = Object.entries(catCount).sort((a, b) => b[1] - a[1])[0];
  const estMinutes = pending.length * 25;

  let alertHtml = "";
  if (overdue.length > 0) {
    alertHtml = `<div class="ai-alert-card danger">🚨 <strong>Mode Darurat (${overdue.length} Terlambat):</strong> Segera tuntaskan <em>"${escapeHTML(overdue[0].task.name)}"</em> sebelum mengerjakan tugas lain!</div>`;
  } else if (dueToday.length > 0) {
    alertHtml = `<div class="ai-alert-card">🔥 <strong>Deadline Hari Ini:</strong> Kunci fokusmu pada <em>"${escapeHTML(dueToday[0].task.name)}"</em> agar tidak melewati batas hari ini.</div>`;
  } else if (dueSoon.length > 0) {
    alertHtml = `<div class="ai-alert-card">⏳ <strong>Peringatan Tenggat Dekat:</strong> Dahulukan <em>"${escapeHTML(dueSoon[0].task.name)}"</em> (${dueSoon[0].info.label}) sebelum menumpuk.</div>`;
  } else if (analyzed[0].info.hasDeadline) {
    alertHtml = `<div class="ai-alert-card safe">📅 <strong>Jadwal Terkendali:</strong> Target terdekat adalah <em>"${escapeHTML(analyzed[0].task.name)}"</em> (${analyzed[0].info.label}).</div>`;
  } else {
    alertHtml = `<div class="ai-alert-card safe">📌 <strong>Saran Mulai Cepat:</strong> Kerjakan <em>"${escapeHTML(pending[0].name)}"</em> selama 25 menit pertama untuk membangun momentum.</div>`;
  }

  const topList = analyzed.slice(0, 3).map((item, idx) =>
    `<div class="ai-step-item">
      <span><strong>#${idx + 1}</strong> ${escapeHTML(item.task.name)}</span>
      <span style="opacity:0.85; font-size:0.72rem; white-space:nowrap;">${item.info.label.split('(')[0].trim()}</span>
    </div>`
  ).join("");

  const strategyBox = `<div style="margin-top:10px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.14); font-size:0.78rem; color:#e0e7ff;">
    📊 <strong>Strategi AI:</strong> Fokus pada kategori <strong>${escapeHTML(topCat[0])}</strong> (${topCat[1]} tugas) • Estimasi total waktu: <strong>±${estMinutes} menit</strong> (${pending.length} sesi Pomodoro).
  </div>`;

  const now = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const timeTag = showTimestamp ? `<span class="ai-timestamp">✓ Dianalisis AI pada ${now}</span>` : "";

  aiEl.innerHTML = `${alertHtml}
    <div style="font-size:0.76rem; font-weight:700; color:#c7d2fe; margin-bottom:5px;">🎯 Urutan Pengerjaan Disarankan:</div>
    <div class="ai-step-list">${topList}</div>
    ${strategyBox}
    ${timeTag}`;
}

function aiBreakdownTask() {
  const aiEl = $("aiMessage");
  const pending = tasks.filter(t => !t.completed && !t.name.startsWith("[1/3]") && !t.name.startsWith("[2/3]") && !t.name.startsWith("[3/3]"))
    .map(t => ({ task: t, info: analyzeDeadline(t.deadline, false) }))
    .sort((a, b) => a.info.daysLeft - b.info.daysLeft);

  if (pending.length === 0) {
    if (aiEl) aiEl.innerHTML = `<div class="ai-alert-card">⚠️ <strong>Tidak ada tugas utama aktif.</strong> Tambahkan 1 tugas terlebih dahulu untuk dipecah oleh AI.</div>`;
    return;
  }

  const target = pending[0].task;
  const steps = [
    { name: `[1/3] Persiapan & Riset: ${target.name}`, desc: `Kumpulkan referensi & bahan awal untuk "${target.name}".` },
    { name: `[2/3] Eksekusi Inti: ${target.name}`, desc: `Kerjakan bagian utama dari "${target.name}" secara fokus.` },
    { name: `[3/3] Finalisasi & Cek Ulang: ${target.name}`, desc: `Periksa ulang hasil akhir sebelum ${target.deadline || "deadline"}.` }
  ];

  for (let i = steps.length - 1; i >= 0; i--) {
    const newTask = {
      id: (Date.now() + i).toString(),
      name: steps[i].name,
      desc: steps[i].desc,
      category: target.category || "Kuliah",
      deadline: target.deadline || "",
      completed: false
    };
    tasks.unshift(newTask);
    fetch(API_URL, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(newTask)
    }).catch(() => {});
  }

  syncLocal(); renderTasks();
  if (aiEl) {
    aiEl.innerHTML = `<div class="ai-alert-card safe">⚡ <strong>AI Auto-Breakdown Berhasil!</strong><br>Tugas <em>"${escapeHTML(target.name)}"</em> telah dipecah menjadi <strong>3 langkah kerja terstruktur</strong> di daftar tugas sebelah kiri.</div>`;
  }
}

loadTasks();
/* END SCRIPT */
