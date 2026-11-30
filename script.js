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
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (e) {}
}

function analyzeDeadline(deadlineStr, completed = false) {
  if (!deadlineStr) {
    return {
      hasDeadline: false, label: "Tanpa deadline", badgeClass: "neutral",
      daysLeft: Infinity, isUrgent: false, isOverdue: false
    };
  }
  const cleanDate = String(deadlineStr).split("T")[0];
  const parts = cleanDate.split("-");
  if (parts.length !== 3) {
    return {
      hasDeadline: true, label: cleanDate, badgeClass: "neutral",
      daysLeft: Infinity, isUrgent: false, isOverdue: false
    };
  }
  const targetDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const daysLeft = Math.round((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const formattedDate = targetDate.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

  if (completed) {
    return { hasDeadline: true, label: `📅 ${formattedDate} (Selesai)`, badgeClass: "done-badge", daysLeft, isUrgent: false, isOverdue: false };
  }
  if (daysLeft < 0) {
    return { hasDeadline: true, label: `⚠️ Terlambat ${Math.abs(daysLeft)} hari (${formattedDate})`, badgeClass: "high", daysLeft, isUrgent: true, isOverdue: true };
  }
  if (daysLeft === 0) {
    return { hasDeadline: true, label: `🔥 Hari Ini! (${formattedDate})`, badgeClass: "high", daysLeft: 0, isUrgent: true, isOverdue: false };
  }
  if (daysLeft === 1) {
    return { hasDeadline: true, label: `⏰ Besok (${formattedDate})`, badgeClass: "medium", daysLeft: 1, isUrgent: true, isOverdue: false };
  }
  if (daysLeft <= 3) {
    return { hasDeadline: true, label: `⏳ ${daysLeft} hari lagi (${formattedDate})`, badgeClass: "medium", daysLeft, isUrgent: true, isOverdue: false };
  }
  return { hasDeadline: true, label: `📅 ${formattedDate} (${daysLeft} hari lagi)`, badgeClass: "low", daysLeft, isUrgent: false, isOverdue: false };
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
  } catch (err) {}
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
  if (!name) {
    if ($("taskName")) $("taskName").focus();
    return;
  }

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

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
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

// Efek loading interaktif saat tombol "Analisis & Strategi AI" diklik
function runAiAnalysis() {
  const aiEl = $("aiMessage");
  if (!aiEl) return;
  aiEl.innerHTML = "⏳ <em>AI sedang menganalisis seluruh deadline dan beban tugasmu...</em>";
  setTimeout(() => {
    getAdvice(true);
  }, 350);
}

function getAdvice(showTimestamp = false) {
  const aiEl = $("aiMessage");
  if (!aiEl) return;

  const pending = tasks.filter(t => !t.completed);
  const completed = tasks.filter(t => t.completed);

  if (tasks.length === 0) {
    aiEl.innerHTML = "Halo! Daftar tugasmu masih kosong. Klik <strong>+ Tambah Tugas</strong> lalu isi judul dan <strong>deadline</strong> agar AI dapat menyusun strategi pengerjaan.";
    return;
  }
  if (pending.length === 0) {
    aiEl.innerHTML = `🎉 <strong>Target Tercapai!</strong> Seluruh <strong>${completed.length} tugas</strong> sudah selesai 100%.`;
    return;
  }

  const analyzed = pending.map(t => ({ task: t, info: analyzeDeadline(t.deadline, false) }))
    .sort((a, b) => a.info.daysLeft - b.info.daysLeft);

  const overdue = analyzed.filter(x => x.info.isOverdue);
  const dueToday = analyzed.filter(x => x.info.daysLeft === 0);
  const dueSoon = analyzed.filter(x => x.info.daysLeft > 0 && x.info.daysLeft <= 3);

  let msg = [];
  if (overdue.length > 0) {
    msg.push(`🚨 <strong>Prioritas Darurat:</strong> Ada <strong>${overdue.length} tugas terlambat</strong>. Segera kejar <em>"${escapeHTML(overdue[0].task.name)}"</em> terlebih dahulu!`);
  } else if (dueToday.length > 0) {
    msg.push(`🔥 <strong>Fokus Hari Ini:</strong> Selesaikan <em>"${escapeHTML(dueToday[0].task.name)}"</em> karena jatuh tempo <strong>hari ini</strong>.`);
  } else if (dueSoon.length > 0) {
    msg.push(`⏳ <strong>Rekomendasi Jadwal:</strong> Kerjakan <em>"${escapeHTML(dueSoon[0].task.name)}"</em> (${dueSoon[0].info.label}) sebelum menumpuk.`);
  } else if (analyzed[0].info.hasDeadline) {
    msg.push(`📅 <strong>Jadwal Terkendali:</strong> Tugas terdekatmu adalah <em>"${escapeHTML(analyzed[0].task.name)}"</em> (${analyzed[0].info.label}).`);
  } else {
    msg.push(`📌 Kamu punya <strong>${pending.length} tugas aktif</strong>. Mulailah dari <em>"${escapeHTML(pending[0].name)}"</em>.`);
  }

  // Susun urutan top 3 tugas rekomendasi AI
  const topList = analyzed.slice(0, 3).map((item, idx) =>
    `${idx + 1}. <strong>${escapeHTML(item.task.name)}</strong> (${item.info.label})`
  ).join("<br>");

  msg.push(`🎯 <strong>Urutan Pengerjaan Disarankan:</strong><br>${topList}`);

  if (showTimestamp) {
    const now = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    msg.push(`<small style="opacity:0.8">✓ Dianalisis AI pada ${now}</small>`);
  }

  aiEl.innerHTML = msg.join("<br><br>");
}

function aiBreakdownTask() {
  const aiEl = $("aiMessage");
  const pending = tasks.filter(t => !t.completed && !t.name.startsWith("[1/3]") && !t.name.startsWith("[2/3]") && !t.name.startsWith("[3/3]"))
    .map(t => ({ task: t, info: analyzeDeadline(t.deadline, false) }))
    .sort((a, b) => a.info.daysLeft - b.info.daysLeft);

  if (pending.length === 0) {
    if (aiEl) {
      aiEl.innerHTML = "⚠️ <strong>Belum ada tugas utama aktif</strong> untuk dipecah. Tambahkan 1 tugas baru terlebih dahulu, lalu tekan tombol ini lagi.";
    }
    return;
  }

  const target = pending[0].task;
  const steps = [
    { name: `[1/3] Persiapan & Bahan: ${target.name}`, desc: `Kumpulkan referensi dan kerangka awal untuk "${target.name}".` },
    { name: `[2/3] Pengerjaan Utama: ${target.name}`, desc: `Fokus menyelesaikan bagian inti dari "${target.name}".` },
    { name: `[3/3] Review & Pengumpulan: ${target.name}`, desc: `Periksa ulang hasil akhir sebelum ${target.deadline || "deadline"}.` }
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
    aiEl.innerHTML = `⚡ <strong>AI Auto-Breakdown Selesai!</strong><br><br>Tugas <em>"${escapeHTML(target.name)}"</em> telah dipecah menjadi <strong>3 langkah bertahap</strong> di daftar tugas sebelah kiri.`;
  }
}

document.addEventListener("DOMContentLoaded", loadTasks);
if (document.readyState !== "loading") loadTasks();
