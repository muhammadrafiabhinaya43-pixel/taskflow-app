const API_URL = 'https://taskflow-app-gx1r.vercel.app/api/tasks';
const STORAGE_KEY = 'taskflow_backup_tasks';

let tasks = [];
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

async function loadTasks() {
  if ($("taskList")) {
    $("taskList").innerHTML = '<div class="empty"><h3>⏳ Memuat tugas...</h3></div>';
  }
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (Array.isArray(data)) {
      tasks = data.map(item => ({
        ...item,
        id: String(item.id || item.taskId || Date.now())
      }));
      syncLocal();
    }
  } catch (err) {
    console.warn("Memuat dari penyimpanan lokal:", err);
    tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  }
  renderTasks();
}

function openForm() {
  if ($("taskForm")) $("taskForm").classList.remove("hidden");
  if ($("formTitle")) {
    $("formTitle").textContent = editId !== null ? "Edit Tugas" : "Tambah Tugas Baru";
  }
}

function closeForm() {
  if ($("taskForm")) $("taskForm").classList.add("hidden");
  if ($("taskName")) $("taskName").value = "";
  if ($("taskDesc")) $("taskDesc").value = "";
  if ($("deadline")) $("deadline").value = "";
  editId = null;
}

async function saveTask() {
  const nameInput = $("taskName");
  const name = nameInput ? nameInput.value.trim() : "";
  if (!name) {
    alert("Nama tugas harus diisi!");
    return;
  }

  const data = {
    name,
    desc: $("taskDesc") ? $("taskDesc").value.trim() : "",
    category: $("category") ? $("category").value : "Umum",
    priority: $("priority") ? $("priority").value : "Sedang",
    deadline: $("deadline") ? $("deadline").value : "",
    completed: false
  };

  if (editId !== null) {
    const existing = tasks.find(t => String(t.id) === String(editId));
    if (existing) {
      const updated = { ...existing, ...data, id: String(editId) };
      Object.assign(existing, updated);
      syncLocal();
      closeForm();
      renderTasks();

      try {
        await fetch(`${API_URL}?id=${encodeURIComponent(updated.id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updated)
        });
      } catch (e) {}
    }
  } else {
    const newId = Date.now().toString();
    const newTask = { id: newId, ...data };
    tasks.unshift(newTask);
    syncLocal();
    closeForm();
    renderTasks();

    try {
      await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTask)
      });
    } catch (e) {}
  }
}

async function toggleTask(id) {
  const task = tasks.find(t => String(t.id) === String(id));
  if (!task) return;
  task.completed = !task.completed;
  syncLocal();
  renderTasks();

  try {
    await fetch(`${API_URL}?id=${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(task)
    });
  } catch (e) {}
}

async function deleteTask(id) {
  if (!confirm("Yakin ingin menghapus tugas ini?")) return;
  tasks = tasks.filter(t => String(t.id) !== String(id));
  syncLocal();
  renderTasks();

  try {
    await fetch(`${API_URL}?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" }
    });
  } catch (e) {}
}

function editTask(id) {
  const task = tasks.find(t => String(t.id) === String(id));
  if (!task) return;
  editId = String(id);
  if ($("taskName")) $("taskName").value = task.name;
  if ($("taskDesc")) $("taskDesc").value = task.desc || "";
  if ($("category")) $("category").value = task.category;
  if ($("priority")) $("priority").value = task.priority;
  if ($("deadline")) $("deadline").value = task.deadline || "";
  openForm();
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[c]));
}

function renderTasks() {
  const list = $("taskList");
  if (!list) return;

  const filter = $("filter") ? $("filter").value : "all";
  const search = $("search") ? $("search").value.toLowerCase() : "";

  const filtered = tasks.filter(task => {
    const matchSearch = (task.name || "").toLowerCase().includes(search);
    const matchFilter =
      filter === "all" ||
      (filter === "pending" && !task.completed) ||
      (filter === "completed" && task.completed);
    return matchSearch && matchFilter;
  });

  list.innerHTML = "";
  if (filtered.length === 0) {
    list.innerHTML = '<div class="empty"><h3>📋 Tidak ada tugas</h3><p>Tambahkan tugas baru untuk memulai.</p></div>';
  } else {
    filtered.forEach(task => {
      const priorityClass = { Tinggi: "high", Sedang: "medium", Rendah: "low" }[task.priority] || "medium";
      const date = task.deadline ? new Date(task.deadline + "T00:00:00").toLocaleDateString("id-ID") : "Tanpa deadline";
      list.innerHTML += `
        <div class="task-item ${task.completed ? "done" : ""}">
          <div class="task-info">
            <input type="checkbox" ${task.completed ? "checked" : ""} onchange="toggleTask('${task.id}')">
            <div>
              <h3>${escapeHTML(task.name)}</h3>
              <p>${escapeHTML(task.desc || "Tidak ada deskripsi")}</p>
              <div class="tags">
                <span class="tag">${escapeHTML(task.category)}</span>
                <span class="tag ${priorityClass}">${escapeHTML(task.priority)}</span>
                <span class="tag">📅 ${date}</span>
              </div>
            </div>
          </div>
          <div class="task-actions">
            <button onclick="editTask('${task.id}')" aria-label="Edit tugas">✏️</button>
            <button class="delete" onclick="deleteTask('${task.id}')" aria-label="Hapus tugas">🗑</button>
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
  if ($("circle")) {
    $("circle").style.background = `conic-gradient(#7161dc ${progress}%, #eeedf5 ${progress}%)`;
  }
}

function getAdvice() {
  const pending = tasks.filter(t => !t.completed);
  const high = pending.filter(t => t.priority === "Tinggi");
  const completed = tasks.filter(t => t.completed);
  let message;
  if (pending.length === 0) message = "Hebat! Semua tugas sudah selesai. Pertahankan produktivitasmu! 🎉";
  else if (high.length > 0) message = `Kamu memiliki ${pending.length} tugas yang belum selesai. Saya menyarankan untuk mengerjakan "${high[0].name}" terlebih dahulu karena memiliki prioritas tinggi. Semangat! 💪`;
  else message = `Kamu memiliki ${pending.length} tugas yang belum selesai dan ${completed.length} tugas yang sudah selesai. Cobalah mengerjakan tugas berdasarkan deadline terdekat.`;
  if ($("aiMessage")) $("aiMessage").textContent = message;
}

loadTasks();
