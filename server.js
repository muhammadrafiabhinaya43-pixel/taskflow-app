const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());
app.use(express.static(__dirname));

// Gunakan folder /tmp jika berjalan di Vercel (karena root folder read-only)
const DATA_FILE = process.env.VERCEL
  ? path.join('/tmp', 'tasks.json')
  : path.join(__dirname, 'tasks.json');

function readTasks() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify([]));
    }
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data || '[]');
  } catch (err) {
    return [];
  }
}

function writeTasks(tasks) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));
}

// Halaman utama
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Ambil semua tugas
app.get('/api/tasks', (req, res) => {
  res.json(readTasks());
});

// Tambah tugas baru
app.post('/api/tasks', (req, res) => {
  const tasks = readTasks();
  const newTask = {
    id: Date.now().toString(),
    text: req.body.text,
    category: req.body.category || 'Umum',
    priority: req.body.priority || 'Sedang',
    completed: false,
    createdAt: new Date().toISOString()
  };
  tasks.push(newTask);
  writeTasks(tasks);
  res.status(201).json(newTask);
});

// Ubah status selesai/belum atau edit tugas
app.put('/api/tasks/:id', (req, res) => {
  const tasks = readTasks();
  const index = tasks.findIndex(t => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Tugas tidak ditemukan' });

  tasks[index] = { ...tasks[index], ...req.body };
  writeTasks(tasks);
  res.json(tasks[index]);
});

// Hapus tugas
app.delete('/api/tasks/:id', (req, res) => {
  let tasks = readTasks();
  tasks = tasks.filter(t => t.id !== req.params.id);
  writeTasks(tasks);
  res.json({ success: true });
});

// Jalankan server secara lokal (bukan di Vercel)
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server TaskFlow berjalan di http://localhost:${PORT}`);
  });
}

module.exports = app;