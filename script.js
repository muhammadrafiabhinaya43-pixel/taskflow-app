const API_URL = 'https://taskflow-app-gx1r.vercel.app/api/tasks';
const STORAGE_KEY = 'taskflow_backup_tasks';

let tasks = [];
let editId = null;
const $ = id => document.getElementById(id);

$("today").textContent = new Date().toLocaleDateString("id-ID", {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
});

function syncLocal() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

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
    syncLocal();
    renderTasks();
  } catch (err) {
    console.warn("Beralih ke penyimpanan lokal:", err);
    tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    renderTasks();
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

  if (editId !== null) {
    const existing = tasks.find(t => String(t.id) === String(editId));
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
