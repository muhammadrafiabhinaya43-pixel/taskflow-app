const API_URL = 'https://taskflow-app-gx1r.vercel.app/api/tasks';

let tasks = [];
let editId = null;
const $ = id => document.getElementById(id);

$("today").textContent = new Date().toLocaleDateString("id-ID", {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
});

// Ambil semua tugas dari API saat halaman dibuka
async function loadTasks() {
  $("taskList").innerHTML = '<div class="empty"><h3>⏳ Memuat tugas dari cloud...</h3></div>';
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    tasks = data.map(item => ({
      ...item,
      id: String(item.id || item.taskId || Date.now())
    }));
    renderTasks();
  } catch (err) {
    console.error("Gagal memuat tugas:", err);
    $("taskList").innerHTML = '<div class="empty"><h3>⚠️ Gagal terhubung ke server</h3><p>Periksa URL API atau koneksi internet Anda.</p></div>';
  }
}

function openForm() {
  $("taskForm").classList.remove("hidden");
  $("formTitle").textContent = editId !== null ? "Edit Tugas" : "Tambah Tugas Baru";
}

function closeForm() {
  $("taskForm").classList.add("hidden");
  $("taskName").value = "";
  $("taskDesc").value = "";
  $("deadline").value = "";
  editId = null;
}

async function saveTask() {
  const name = $("taskName").value.trim();
  if (!name) {
    alert("Nama tugas harus diisi!");
    return;
  }

  const data = {
    name,
    desc: $("taskDesc").value.trim(),
    category: $("category").value,
    priority: $("priority").value,
    deadline: $("deadline").value,
    completed: false
  };

  try {
    if (editId !== null) {
      const existing = tasks.find(t => String(t.id) === String(editId));
      const updated = { ...existing, ...data, id: String(editId) };
      const res = await fetch(`${API_URL}?id=${encodeURIComponent(editId)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      Object.assign(existing, updated);
    } else {
      const newId = Date.now().toString();
      const newTask = { id: newId, ...data };
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTask)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const savedTask = await res.json();
      tasks.unshift({ ...newTask, ...savedTask, id: String(savedTask.id || newId) });
    }
    closeForm();
    renderTasks();
  } catch (err) {
    alert("Gagal menyimpan tugas ke database!");
    console.error(err);
  }
}

async function toggleTask(id) {
  const task = tasks.find(t => String(t.id) === String(id));
  if (!task) return;
  task.completed = !task.completed;
  renderTasks();

  try {
    const res = await fetch(`${API_URL}?id=${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(task)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (err) {
    alert("Gagal memperbarui status tugas!");
    console.error(err);
  }
}

async function deleteTask(id) {
  if (!confirm("Yakin ingin menghapus tugas ini?")) return;
  try {
    const res = await fetch(`${API_URL}?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    tasks = tasks.filter(t => String(t.id) !== String(id));
    renderTasks();
  } catch (err) {
    alert("Gagal menghapus tugas!");
    console.error(err);
  }
}

function editTask(id) {
  const task = tasks.find(t => String(t.id) === String(id));
  if (!task) return;
  editId = String(id);
  $("taskName").value = task.name;
  $("taskDesc").value = task.desc || "";
  $("category").value = task.category;
  $("priority").value = task.priority;
  $("deadline").value = task.deadline || "";
  openForm();
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[c]));
}

function renderTasks() {
  const list = $("taskList"), filter = $("filter").value, search = $("search").value.toLowerCase();
  const filtered = tasks.filter(task => {
    const matchSearch = task.name.toLowerCase().includes(search);
    const matchFilter = filter === "all" || (filter === "pending" && !task.completed) || (filter === "completed" && task.completed);
    return matchSearch && matchFilter;
  });

  list.innerHTML = "";
  if (filtered.length === 0) {
    list.innerHTML = '<div class="empty"><h3>📋 Tidak ada tugas</h3><p>Tambahkan tugas baru untuk memulai.</p></div>';
  }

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
  updateStats();
}

function updateStats() {
  const total = tasks.length, completed = tasks.filter(t => t.completed).length, pending = total - completed;
  const progress = total ? Math.round(completed / total * 100) : 0;
  $("total").textContent = total;
  $("pending").textContent = pending;
  $("completed").textContent = completed;
  $("progress").textContent = progress + "%";
  $("circleText").textContent = progress + "%";
  $("circle").style.background = `conic-gradient(#7161dc ${progress}%, #eeedf5 ${progress}%)`;
}

function getAdvice() {
  const pending = tasks.filter(t => !t.completed);
  const high = pending.filter(t => t.priority === "Tinggi");
  const completed = tasks.filter(t => t.completed);
  let message;
  if (pending.length === 0) message = "Hebat! Semua tugas sudah selesai. Pertahankan produktivitasmu! 🎉";
  else if (high.length > 0) message = `Kamu memiliki ${pending.length} tugas yang belum selesai. Saya menyarankan untuk mengerjakan "${high[0].name}" terlebih dahulu karena memiliki prioritas tinggi. Semangat! 💪`;
  else message = `Kamu memiliki ${pending.length} tugas yang belum selesai dan ${completed.length} tugas yang sudah selesai. Cobalah mengerjakan tugas berdasarkan deadline terdekat.`;
  $("aiMessage").textContent = message;
}

loadTasks();
